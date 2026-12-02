import { useEffect, useState } from "react";
import { API } from "../App";
import VerdictCard from "../Components/VerdictCard";
import { Highlight, Section, Card, Stat, PillBar } from "../Components/Primitives";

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
      <section className="hero section-heading">
        <p className="section-eyebrow">CHECK · Check a claim</p>
        <div className="section-rule" aria-hidden="true" />
        <h1>Check the claim. <Highlight>Find the evidence.</Highlight></h1>
        <p>Paste a post or headline. We will explain what is known.</p>
      </section>
      <Section eyebrow="WHY THIS MATTERS" id="why-heading" title="">
        <div className="stat-strip" aria-label="UK health literacy statistics">
          <Stat value="45%" label="of UK adults do not understand written health information" emphasize />
          <Stat value="50%" label="of UK adults struggle to access trusted health information" />
          <Stat value="2/3" label="say independent verification would increase trust" emphasize />
        </div>
      </Section>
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

      <Section eyebrow="COMMON MYTHS" id="myths-heading" title="Pre-checked health claims">
        <div className="myth-grid">
          {myths.map((myth) => (
            <Card variant="default" className="myth-card" key={myth.id}>
              <PillBar label={myth.verdict} emphasize={myth.verdict !== "Supported"} />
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
            </Card>
          ))}
        </div>
      </Section>

      <Section eyebrow="HOW WE VERIFY" id="verify-heading" title="How evidence is checked">
        <p>We use named organisations and source tiers. Exact claims can receive a reviewed verdict. Unknown claims receive “Can't verify”.</p>
        <div className="verify-grid">
          <Card variant="numbered" number="01" title="Named source"><p>UK public health or NHS sources are listed and linked.</p></Card>
          <Card variant="numbered" number="02" title="Clinical guideline"><p>Guidance such as NICE is distinguished from general commentary.</p></Card>
          <Card variant="numbered" number="03" title="Regulator"><p>Sources such as MHRA are labelled by source type.</p></Card>
        </div>
        <p>Content is only as current as its review date. The rules are simple and can miss context.</p>
      </Section>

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
