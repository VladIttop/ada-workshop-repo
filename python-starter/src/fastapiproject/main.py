import json
import math
import os
import re
import time
import urllib.request
from collections import defaultdict
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


DATA_DIR = Path(__file__).resolve().parents[2] / "data"
with (DATA_DIR / "knowledge_base.json").open(encoding="utf-8") as f:
    KNOWLEDGE = json.load(f)
with (DATA_DIR / "myths.json").open(encoding="utf-8") as f:
    MYTHS = json.load(f)

app = FastAPI(title="TrustCheck Health API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# A small in-memory, privacy-safe rate limiter. It stores only IP and timestamps,
# never request text or request bodies.
RATE_WINDOW_SECONDS = 60
RATE_LIMIT = 30
request_times = defaultdict(list)


@app.middleware("http")
async def rate_limit(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        request_times[ip] = [t for t in request_times[ip] if now - t < RATE_WINDOW_SECONDS]
        if len(request_times[ip]) >= RATE_LIMIT:
            raise HTTPException(status_code=429, detail="Please wait a moment and try again.")
        request_times[ip].append(now)
    return await call_next(request)


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1200)
    reading_level: str = "Simple"


class CheckRequest(BaseModel):
    claim: str = Field(min_length=1, max_length=3000)


class ReportRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    source: Optional[str] = Field(default=None, max_length=500)


EMERGENCY_PATTERNS = {
    "chest pain": r"\b(chest pain|chest tightness|crushing chest)\b",
    "difficulty breathing": r"\b(cannot breathe|can't breathe|can't breath|difficulty breathing|breathless|shortness of breath)\b",
    "stroke signs": r"\b(stroke|face droop|face drooping|slurred speech|speech is slurred|arm weakness|fast)\b",
    "severe bleeding": r"\b(severe bleeding|bleeding won't stop|bleeding will not stop|blood won't stop|blood will not stop|won't stop|will not stop|haemorrhage)\b",
    "suicidal thoughts": r"\b(suicide|suicidal|kill myself|end my life|self harm|hurt myself)\b",
    "anaphylaxis": r"\b(anaphylaxis|throat swelling|tongue swelling|severe allergic reaction|throat is swelling)\b",
    "infant emergency": r"\b(baby not breathing|baby can't breathe|infant emergency|baby not waking|baby is not waking|baby seizure)\b",
}


def detect_red_flags(text: str) -> list[str]:
    cleaned = text.lower()
    found = []
    for label, pattern in EMERGENCY_PATTERNS.items():
        if re.search(pattern, cleaned, re.IGNORECASE):
            found.append(label)
    return found


def sanitize(text: str) -> str:
    text = re.sub(r"<[^>]*>", " ", text)
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", " ", text)
    return " ".join(text.split()).strip()


def bm25(question: str, entries: list[dict], k1: float = 1.5, b: float = 0.75) -> list[tuple[float, dict]]:
    tokens = re.findall(r"[a-z]+", question.lower())
    token_set = set(tokens)
    docs = []
    for entry in entries:
        words = re.findall(r"[a-z]+", " ".join([
            entry["topic"],
            entry["plain_language_summary"],
            entry["detailed_content"],
            " ".join(entry.get("keywords", [])),
        ]).lower())
        docs.append((entry, words))
    avgdl = sum(len(words) for _, words in docs) / max(1, len(docs))
    scores = []
    for entry, words in docs:
        dl = len(words)
        score = 0.0
        for term in token_set:
            frequency = words.count(term)
            if frequency:
                idf = math.log(1 + (len(docs) - sum(term in d for _, d in docs) + 0.5) / (sum(term in d for _, d in docs) + 0.5))
                score += idf * frequency * (k1 + 1) / (frequency + k1 * (1 - b + b * dl / avgdl))
        scores.append((score, entry))
    return sorted(scores, key=lambda item: item[0], reverse=True)


def sentence_count(text: str) -> int:
    return max(1, len(re.findall(r"[.!?]+", text)))


def syllable_count(word: str) -> int:
    word = re.sub(r"[^a-z]", "", word.lower())
    if not word:
        return 0
    groups = len(re.findall(r"[aeiouy]+", word))
    if word.endswith("e") and not word.endswith("le"):
        groups -= 1
    return max(1, groups)


def flesch_reading_ease(text: str) -> float:
    words = re.findall(r"[A-Za-z'-]+", text)
    if not words:
        return 100.0
    syllables = sum(syllable_count(word) for word in words)
    return round(206.835 - 1.015 * len(words) / sentence_count(text) - 84.6 * syllables / len(words), 1)


FORBIDDEN_DIAGNOSTIC_PHRASES = [
    r"\byou (have|likely have)\b",
    r"\byou are (definitely|certainly)\b",
    r"\bdiagnos(ed|is)\b",
]
FORBIDDEN_PRESCRIBING = [
    r"\btake\s+\d+\s*(mg|ml|tablets?|pills?)",
]


def validate_answer(answer: dict) -> bool:
    combined = " ".join([
        answer.get("summary", ""),
        answer.get("meaning", ""),
        answer.get("now", ""),
        answer.get("help", ""),
    ]).lower()
    if not answer.get("sources"):
        return False
    if answer.get("urgency") not in {"Self-care", "See GP", "Urgent", "Emergency"}:
        return False
    for pattern in FORBIDDEN_DIAGNOSTIC_PHRASES + FORBIDDEN_PRESCRIBING:
        if re.search(pattern, combined, re.IGNORECASE):
            return False
    return True


def optional_llm_rewrite(entry: dict, template_answer: dict, reading_level: str) -> dict:
    api_key = os.getenv("LLM_REWRITE_API_KEY")
    api_url = os.getenv("LLM_REWRITE_URL")
    if not api_key or not api_url:
        return template_answer

    prompt = (
        "Rewrite only the retrieved passage below for the requested reading level. "
        "Do not add facts, diagnosis, drug doses, or an urgency level. "
        "Return JSON with summary, meaning, now, and help. "
        f"Reading level: {reading_level}. Retrieved passage: "
        + json.dumps({
            "summary": entry["plain_language_summary"],
            "detailed_content": entry["detailed_content"],
            "red_flag_notes": entry["red_flag_notes"],
        })
    )
    body = json.dumps({
        "model": os.getenv("LLM_REWRITE_MODEL", "gpt-4o-mini"),
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0,
        "response_format": {"type": "json_object"},
    }).encode("utf-8")
    request = urllib.request.Request(
        api_url,
        data=body,
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=8) as response:
            payload = json.loads(response.read().decode("utf-8"))
        content = payload["choices"][0]["message"]["content"]
        rewritten = json.loads(content)
        candidate = dict(template_answer)
        candidate.update({
            "summary": str(rewritten["summary"])[:800],
            "meaning": str(rewritten["meaning"])[:800],
            "now": str(rewritten["now"])[:1200],
            "help": str(rewritten["help"])[:1200],
        })
        if validate_answer(candidate):
            candidate["readability_score"] = flesch_reading_ease(
                candidate["summary"] + " " + candidate["meaning"] + " " + candidate["now"]
            )
            return candidate
    except (KeyError, TypeError, ValueError, json.JSONDecodeError, OSError):
        pass
    return template_answer


def fallback_answer(entry: dict, reading_level: str) -> dict:
    if reading_level == "Detailed":
        summary = entry["detailed_content"]
        meaning = "This topic can have several causes. The information below gives general possibilities, but it cannot confirm what is wrong."
        now = entry["detailed_content"]
    elif reading_level == "Standard":
        summary = entry["plain_language_summary"]
        meaning = "There are several possible causes. It is not possible to diagnose from this short description."
        now = entry["detailed_content"]
    else:
        summary = entry["plain_language_summary"]
        meaning = "This could mean several things. This app cannot tell you for sure what is wrong."
        now = entry["detailed_content"]
    return {
        "summary": summary,
        "meaning": meaning,
        "now": now,
        "help": entry["red_flag_notes"] or "If you are worried, contact NHS 111 or your GP.",
        "urgency": entry["urgency"],
        "sources": [entry["source"]],
        "source_tier": entry["source_tier"],
        "freshness": "Reviewed " + entry["source"]["last_reviewed"],
        "confidence": "Medium",
        "confidence_reason": "Based on a matching entry in the curated, but not clinically reviewed, knowledge base.",
        "not_diagnosis": "This is general information, not a diagnosis.",
        "risk_icons": [],
        "readability_score": 100.0,
    }


def emergency_response(red_flags: list[str]) -> dict:
    names = ", ".join(red_flags)
    return {
        "summary": "This sounds like it may need urgent help.",
        "meaning": "You reported signs that could be an emergency. A safe answer cannot wait for more checking.",
        "now": "If you or someone else is in immediate danger, call 999 or go to A&E now.",
        "help": "For urgent advice, use NHS 111. If this is emotional distress or suicidal thoughts, Samaritans is 116 123.",
        "urgency": "Emergency",
        "sources": [
            {"organisation": "NHS", "title": "Urgent and emergency care", "url": "https://www.nhs.uk/nhs-services/urgent-and-emergency-care/", "last_reviewed": "2025-03-01"}
        ],
        "source_tier": "Official guidance",
        "freshness": "Reviewed 2025-03-01",
        "confidence": "High",
        "confidence_reason": "Emergency signs were detected: " + names + ".",
        "not_diagnosis": "This does not diagnose you. It tells you to get urgent help.",
        "red_flags": red_flags,
        "risk_icons": [],
        "readability_score": 85.0,
    }


@app.get("/api/health")
def health():
    return {"status": "ok", "mode": "offline-fallback"}


@app.get("/api/sources")
def sources():
    unique = {}
    for entry in KNOWLEDGE["entries"]:
        source = entry["source"]
        unique[(source["organisation"], source["title"], source["url"])] = source
    return {"sources": list(unique.values()), "clinical_review_notice": KNOWLEDGE["clinical_review_notice"]}


@app.get("/api/myths")
def myths():
    return {"entries": MYTHS["entries"], "clinical_review_notice": MYTHS["clinical_review_notice"]}


@app.post("/api/ask")
def ask(payload: AskRequest):
    question = sanitize(payload.question)
    reading_level = payload.reading_level if payload.reading_level in {"Simple", "Standard", "Detailed"} else "Simple"
    red_flags = detect_red_flags(question)
    if red_flags:
        return emergency_response(red_flags)

    scored = bm25(question, KNOWLEDGE["entries"])
    top_score, top_entry = scored[0]
    if top_score < 0.35:
        unknown = {
            "summary": "I cannot verify a good match. The available information does not support a reliable answer.",
            "meaning": "The current knowledge base does not support a reliable answer.",
            "now": "Use NHS 111 or speak to a GP for help. Avoid using this app to make a diagnosis.",
            "help": "For urgent symptoms, call 999. Otherwise, NHS 111 or your GP can help.",
            "urgency": "See GP",
            "sources": [{"organisation": "NHS", "title": "Get medical help", "url": "https://111.nhs.uk/", "last_reviewed": "2025-03-01"}],
            "source_tier": "Official guidance",
            "freshness": "Reviewed 2025-03-01",
            "confidence": "Low",
            "confidence_reason": "No close match was found in the curated knowledge base.",
            "not_diagnosis": "This is not a diagnosis.",
            "risk_icons": [],
            "readability_score": 100.0,
        }
        return unknown

    template_answer = fallback_answer(top_entry, reading_level)
    answer = optional_llm_rewrite(top_entry, template_answer, reading_level)
    answer["readability_score"] = flesch_reading_ease(answer["summary"] + " " + answer["meaning"] + " " + answer["now"])
    if not validate_answer(answer):
        return fallback_answer(top_entry, "Simple")
    return answer


MISINFORMATION_PATTERNS = [
    ("miracle cure", r"\b(cure|cures|cured|miracle|secret|100% cure)\b", "A cure claim may be too strong or lack evidence."),
    ("doctors hiding it", r"\b(doctors|pharma|government) (don't|do not|won't|will not) want you to know\b", "Conspiracy language can replace evidence with distrust."),
    ("urgency or fear", r"\b(urgent|act now|before it's too late|deadly|dangerous|will die)\b", "Urgency or fear can pressure you to share or act without checking."),
    ("no source", r"\b(truth|fact|proof)\b", "A strong claim without a named source cannot be checked."),
    ("anecdote", r"\b(my friend|my mother|I tried|works for me|worked for me|one person)\b", "One personal story is not proof for everyone."),
]


def detect_misinformation_patterns(text: str) -> list[dict]:
    found = []
    lowered = text.lower()
    for label, pattern, explanation in MISINFORMATION_PATTERNS:
        if re.search(pattern, lowered, re.IGNORECASE):
            found.append({"label": label, "explanation": explanation})
    return found


@app.post("/api/check")
def check_claim(payload: CheckRequest):
    claim = sanitize(payload.claim)
    patterns = detect_misinformation_patterns(claim)
    lowered = claim.lower()
    exact = [entry for entry in MYTHS["entries"] if entry["claim"].lower() in lowered or lowered in entry["claim"].lower()]

    if exact:
        entry = exact[0]
        verdict = entry["verdict"]
        explanation = entry["explanation"]
        evidence = "This claim matches a pre-reviewed myth card. The card is compared with a named source, but the source should be opened and read."
        source = entry["source"]
        tier = entry["source_tier"]
    else:
        scored = bm25(claim, [
            {
                "topic": entry["claim"],
                "plain_language_summary": entry["explanation"],
                "detailed_content": entry["explanation"],
                "keywords": entry["patterns"],
            } for entry in MYTHS["entries"]
        ])
        if scored and scored[0][0] >= 5.5:
            entry = MYTHS["entries"][MYTHS["entries"].index(next(x for x in MYTHS["entries"] if x["claim"] == scored[0][1]["topic"]))]
            verdict = entry["verdict"]
            explanation = entry["explanation"]
            evidence = "This was matched by topic to a pre-reviewed myth card."
            source = entry["source"]
            tier = entry["source_tier"]
        else:
            verdict = "Can't verify"
            explanation = "There is not enough matching, reviewed evidence in this small knowledge base to decide."
            evidence = "No exact or close reviewed source match was found. This tool cannot prove the claim right or wrong."
            source = {"organisation": "NHS", "title": "Choosing reliable health information", "url": "https://www.nhs.uk/using-the-nhs/about-the-nhs/", "last_reviewed": "2025-03-01"}
            tier = "Official guidance"

    return {
        "verdict": verdict,
        "explanation": explanation,
        "evidence": evidence,
        "patterns": patterns,
        "sources": [source],
        "source_tier": tier,
        "confidence": "Medium" if verdict != "Can't verify" else "Low",
        "not_diagnosis": "This checks information, not a personal diagnosis.",
    }


@app.post("/api/report")
def report(payload: ReportRequest):
    # Deliberately no body persistence or logging. This is a stub acknowledgement.
    return {"status": "received", "message": "Thank you. This demo does not send or save reports."}
