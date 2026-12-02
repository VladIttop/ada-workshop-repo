import { useState } from "react";
import { API } from "../App";
import AnswerCard from "../Components/AnswerCard";
import EmergencyBanner from "../Components/EmergencyBanner";
import ReadingControls from "../Components/ReadingControls";
import { Highlight, Chip, Card } from "../Components/Primitives";

const prompts = [
  "I have a sore throat",
  "I have a fever",
  "My back hurts",
  "I cannot sleep",
  "I have a rash",
];
const topics = ["Cold", "Flu", "Headache", "Burn", "UTI", "Anxiety"];

export default function AskPage({ prefs, setPrefs }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(null);
  const [emergency, setEmergency] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event?.preventDefault();
    const text = question.trim();
    if (!text) return;
    setLoading(true);
    setError("");
    setAnswer(null);
    setEmergency(null);
    try {
      const response = await fetch(`${API}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, reading_level: prefs.readingLevel }),
      });
      if (!response.ok) throw new Error("Request failed");
      const data = await response.json();
      if (data.urgency === "Emergency" && data.red_flags) setEmergency(data.red_flags);
      else setAnswer(data);
    } catch {
      setError("The answer service is not reachable. For urgent help call 999. For urgent advice call NHS 111.");
    } finally {
      setLoading(false);
    }
  };

  const readAloud = (text) => {
    if (!("speechSynthesis" in window)) {
      setError("Read aloud is not supported by this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  const choose = (text) => {
    setQuestion(text);
  };

  return (
    <div className="page ask-page">
      {emergency && <EmergencyBanner redFlags={emergency} />}
      <section className="hero section-heading">
        <p className="section-eyebrow">ASK · Free. Private. No account.</p>
        <div className="section-rule" aria-hidden="true" />
        <h1>Ask a health question. Get <Highlight>clear, sourced</Highlight> answers.</h1>
        <p>Get calm, plain-language guidance with sources.</p>
      </section>
      <ReadingControls prefs={prefs} setPrefs={setPrefs} />
      <form onSubmit={submit} className="ask-form">
        <label htmlFor="health-question">Describe your concern</label>
        <textarea
          id="health-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="For example: I have a sore throat"
          maxLength={1200}
        />
        <button type="submit" disabled={loading || !question.trim()}>
          {loading ? "Checking safe guidance…" : "Get guidance"}
        </button>
      </form>
      <section className="quick-options" aria-labelledby="example-heading">
        <h2 id="example-heading">Try an example</h2>
        <div className="chips">
          {prompts.map((prompt) => <Chip key={prompt} onClick={() => choose(prompt)}>{prompt}</Chip>)}
        </div>
        <h2>Common topics</h2>
        <div className="chips">
          {topics.map((topic) => <Chip key={topic} onClick={() => choose(`What can I do for ${topic.toLowerCase()}?`)}>{topic}</Chip>)}
        </div>
      </section>
      {loading && <p className="loading" role="status">Checking trusted guidance. No conversation is being saved.</p>}
      {error && <div className="error-state" role="alert"><p>{error}</p></div>}
      {answer && <AnswerCard answer={answer} readAloud={readAloud} />}
      <Card variant="default" className="privacy-note">
        <strong>Privacy:</strong> This page does not save your question or keep a chat. Nothing is stored unless you print or export it.
      </Card>
    </div>
  );
}
