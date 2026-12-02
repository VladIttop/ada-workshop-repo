export default function SourceChip({ source }) {
  return (
    <a className="source-chip" href={source.url} target="_blank" rel="noreferrer">
      <strong>{source.organisation}</strong>
      <span>{source.title}</span>
      {source.last_reviewed && <small>✓ Last reviewed {source.last_reviewed}</small>}
    </a>
  );
}
