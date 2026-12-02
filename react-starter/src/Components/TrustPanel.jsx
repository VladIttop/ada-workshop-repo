import { Stat, PillBar } from "./Primitives";

export default function TrustPanel({ answer }) {
  return (
    <aside className="trust-panel" aria-label="Trust information">
      <h3>Trust panel</h3>
      <div className="trust-stats">
        <Stat value="SRC" label={answer.source_tier} emphasize />
        <Stat value="NEW" label={answer.freshness} />
        <Stat value={answer.confidence?.charAt(0) || "?"} label={`${answer.confidence} confidence`} emphasize />
      </div>
      <PillBar label={`Confidence: ${answer.confidence}`} emphasize />
      <dl>
        <div><dt>Why</dt><dd>{answer.confidence_reason}</dd></div>
        <div><dt>Readability</dt><dd>Score {answer.readability_score}</dd></div>
      </dl>
      <p><strong>Not a diagnosis:</strong> {answer.not_diagnosis}</p>
    </aside>
  );
}
