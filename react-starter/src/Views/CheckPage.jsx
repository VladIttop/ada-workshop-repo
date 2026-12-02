import { useEffect, useState } from "react";
import { API } from "../App";
import VerdictCard from "../Components/VerdictCard";

const bundledMyths = [
  { id: "garlic", claim: "Garlic cures infections", verdict: "False", explanation: "Garlic is a food and may have laboratory activity, but it does not replace infection treatment." },
  { id: "vaccines", claim: "Vaccines cause autism", verdict: "False", explanation: "Large studies do not show a link between vaccines and autism." },
  { id: "antibiotics", claim: "Antibiotics treat colds and flu", verdict: "False", explanation: "Antibiotics treat bacteria, not viral colds or flu." },
];

export default function CheckPage() {
  const [claim, setClaim] = useState("");
  const [result, setResult] = useState(null);
  const [myths, setMyths] = useState(bundledMyths);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState("");

  useEffect(() => {
    fetch(`${API}/api/myths`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => setMyths(data.entries))
      .catch(() => setMyths(bundledMyths));
  }, []);

  const check = async (event) => {
    event.preventDefault();
    if (!claim.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch(`${API}/api/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim }),
      });
      if (!response.ok) throw new Error("Request failed");
      setResult(await response.json());
    } catch {
      setError("The checker is not reachable. You can still read the bundled common myths below. NHS 111 can help with health questions.");
    } finally {
      setLoading(false);
    }
  };

  const shareOrPrint = (myth) => {
    const text = `${myth.claim}\nVerdict: ${myth.verdict}\n${myth.explanation}`;
    if (navigator.share) navigator.share({ title: "TrustCheck Health myth check", text }).catch(() => {});
    else window.print();
  };

  const sendReport = async (event) => {
    event.preventDefault();
    if (!report.trim()) return;
    try {
      await fetch(`${API}/api/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: report }),
      });
    } catch {
      // The stub is local-only by design; do not persist or prompt again.
    }
    setReport("");
  };

  return (
    <div className="page check-page">
      <section className="hero">
        <p className="eyebrow">Check a claim</p>
        <h1>Does it have trusted support?</h1>
        <p>Paste a post or headline. We will explain what is known.</p>
      </section>
      <form onSubmit={check} className="check-form">
        <label htmlFor="claim">Claim or post</label>
        <textarea
          id="claim"
          value={claim}
          onChange={(event) => setClaim(event.target.value)}
          placeholder="For example: Garlic cures infections"
          maxLength={3000}
        />
        <button type="submit" disabled={loading || !claim.trim()}>
          {loading ? "Checking the claim…" : "Check this claim"}
        </button>
      </form>
      {loading && <p className="loading" role="status">Checking evidence and red flags…</p>}
      {error && <div className="error-state" role="alert"><p>{error}</p></div>}
      {result && <VerdictCard result={result} />}

      <section className="myths" aria-labelledby="myths-heading">
        <h2 id="myths-heading">Common myths</h2>
        <div className="myth-grid">
          {myths.map((myth) => (
            <article className="myth-card" key={myth.id}>
              <span className="verdict-label">{myth.verdict}</span>
              <h3>{myth.claim}</h3>
              <p>{myth.explanation}</p>
              {myth.source && (
                <a href={myth.source.url} target="_blank" rel="noreferrer">
                  View source: {myth.source.organisation}
                </a>
              )}
              <button type="button" className="secondary" onClick={() => shareOrPrint(myth)}>
                Share or print
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="how-we-verify">
        <h2>How we verify</h2>
        <p>We use named organisations and source tiers. Exact claims can receive a reviewed verdict. Unknown claims receive “Can't verify”.</p>
        <ul>
          <li><strong>Official guidance:</strong> UK public health or NHS sources.</li>
          <li><strong>Clinical guideline:</strong> guidance such as NICE.</li>
          <li><strong>Regulator:</strong> organisations such as MHRA.</li>
        </ul>
        <p>Content is only as current as its review date. The rules are simple and can miss context.</p>
      </section>

      <section className="report-form">
        <h2>Report a problem or suggest a source</h2>
        <form onSubmit={sendReport}>
          <label htmlFor="report">Your note</label>
          <textarea id="report" value={report} onChange={(event) => setReport(event.target.value)} maxLength={2000} />
          <button type="submit" disabled={!report.trim()} className="secondary">Send in this demo</button>
        </form>
      </section>
    </div>
  );
}
