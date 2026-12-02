export default function TrustPanel({ answer }) {
  return (
    <aside className="trust-panel" aria-label="Trust information">
      <h3>Trust panel</h3>
      <dl>
        <div><dt>Source quality</dt><dd>{answer.source_tier}</dd></div>
        <div><dt>Freshness</dt><dd>{answer.freshness}</dd></div>
        <div><dt>Confidence</dt><dd>{answer.confidence}</dd></div>
        <div><dt>Why</dt><dd>{answer.confidence_reason}</dd></div>
        <div><dt>Readability</dt><dd>Score {answer.readability_score}</dd></div>
      </dl>
      <p><strong>Not a diagnosis:</strong> {answer.not_diagnosis}</p>
    </aside>
  );
}
