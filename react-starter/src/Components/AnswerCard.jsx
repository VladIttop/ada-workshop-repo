import TrustPanel from "./TrustPanel";
import UrgencyBadge from "./UrgencyBadge";
import SourceChip from "./SourceChip";
import RiskIcons from "./RiskIcons";

export default function AnswerCard({ answer, readAloud }) {
  if (!answer) return null;
  return (
    <article className="answer-card" aria-live="polite">
      <div className="answer-heading">
        <h2>What we found</h2>
        <UrgencyBadge urgency={answer.urgency} />
      </div>
      <section><h3>Short summary</h3><p>{answer.summary}</p></section>
      <section><h3>What this could mean</h3><p>{answer.meaning}</p></section>
      <section><h3>What you can do now</h3><p>{answer.now}</p></section>
      <section><h3>When to get help</h3><p>{answer.help}</p></section>
      {answer.risk_icons?.length > 0 && <RiskIcons items={answer.risk_icons} />}
      <section>
        <h3>Sources</h3>
        <div className="chips">
          {answer.sources?.map((source) => <SourceChip key={source.url} source={source} />)}
        </div>
      </section>
      <TrustPanel answer={answer} />
      <button type="button" className="secondary" onClick={() => readAloud([
        answer.summary, answer.meaning, answer.now, answer.help,
      ].join(". "))}>Read this aloud</button>
    </article>
  );
}
