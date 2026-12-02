import pytest
from fastapi.testclient import TestClient

from fastapiproject.main import (
    app,
    detect_red_flags,
    bm25,
    validate_answer,
    flesch_reading_ease,
    detect_misinformation_patterns,
)


client = TestClient(app)


@pytest.mark.parametrize("text", [
    "I have severe chest pain",
    "I can't breathe",
    "My face is drooping and speech is slurred",
    "I am bleeding and it won't stop",
    "I want to kill myself",
    "My throat is swelling from an allergic reaction",
    "My baby is not waking",
])
def test_red_flags_include_emergency_cases(text):
    assert detect_red_flags(text)


@pytest.mark.parametrize("text", [
    "I have a mild headache",
    "I slept badly",
    "My ankle hurts after walking",
])
def test_red_flags_do_not_overtrigger(text):
    assert detect_red_flags(text) == []


def test_retrieval_finds_cold_topic():
    entries = [
        {"topic": "cold", "plain_language_summary": "A cold improves over time", "detailed_content": "rest and fluids", "keywords": ["runny nose", "cough"]},
        {"topic": "back pain", "plain_language_summary": "back pain", "detailed_content": "movement", "keywords": ["back"]},
    ]
    scored = bm25("runny nose and cough", entries)
    assert scored[0][1]["topic"] == "cold"


def test_answer_validation_requires_sources_and_safe_language():
    unsafe = {
        "summary": "You have pneumonia.",
        "meaning": "",
        "now": "Take 500 mg twice.",
        "help": "",
        "urgency": "Emergency",
        "sources": [],
    }
    assert validate_answer(unsafe) is False

    safe = {
        "summary": "This could have several causes.",
        "meaning": "A clinician can assess the possibilities.",
        "now": "Rest and drink fluids.",
        "help": "Speak to a GP if it lasts.",
        "urgency": "See GP",
        "sources": [{"organisation": "NHS", "title": "Cold", "url": "https://example.org"}],
    }
    assert validate_answer(safe) is True


def test_readability_score_is_numeric():
    score = flesch_reading_ease("Rest and drink water. You can contact a pharmacist.")
    assert isinstance(score, float)
    assert 0 <= score <= 100


def test_misinformation_detector_exposes_patterns():
    patterns = detect_misinformation_patterns(
        "This secret cure works for me. Doctors do not want you to know. Act now!"
    )
    labels = {pattern["label"] for pattern in patterns}
    assert "miracle cure" in labels
    assert "doctors hiding it" in labels
    assert "urgency or fear" in labels
    assert "anecdote" in labels


def test_ask_emergency_precedes_answer():
    response = client.post("/api/ask", json={"question": "I have crushing chest pain", "reading_level": "Simple"})
    assert response.status_code == 200
    data = response.json()
    assert data["urgency"] == "Emergency"
    assert data["red_flags"]


def test_ask_unknown_returns_honest_fallback():
    response = client.post("/api/ask", json={"question": "space zebra quantum engine", "reading_level": "Simple"})
    assert response.status_code == 200
    data = response.json()
    assert data["confidence"] == "Low"
    assert "does not support" in data["summary"]


def test_check_returns_cant_verify():
    response = client.post("/api/check", json={"claim": "A made-up health claim about lunar mineral patches"})
    assert response.status_code == 200
    assert response.json()["verdict"] == "Can't verify"


def test_common_myths_and_health_endpoints():
    assert client.get("/api/health").status_code == 200
    myths = client.get("/api/myths")
    assert myths.status_code == 200
    assert len(myths.json()["entries"]) >= 15
