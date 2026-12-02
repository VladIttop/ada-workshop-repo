import SourceChip from "./SourceChip";
import { Highlight } from "./Primitives";

export default function VerdictCard({ result }) {
  if (!result) return null;
  return (
    <article className="verdict-card card card-featured" aria-live="polite">
      <p className="verdict-label">Verdict</p>
      <h2><Highlight>{result.verdict}</Highlight></h2>
      <p>{result.explanation}</p>
      <h3>Evidence</h3>
      <p>{result.evidence}</p>
      {result.patterns?.length > 0 && (
        <section>
          <h3>Warning patterns found</h3>
          <ul>
            {result.patterns.map((pattern) => (
              <li key={pattern.label}><strong>{pattern.label}:</strong> {pattern.explanation}</li>
            ))}
          </ul>
        </section>
      )}
      {result.sources?.length > 0 && (
        <div className="chips">
          {result.sources.map((source) => <SourceChip key={source.url} source={source} />)}
        </div>
      )}
      <p className="trust-note"><strong>Not a diagnosis:</strong> {result.not_diagnosis}</p>
    </article>
  );
}
