import TrustPanel from "./TrustPanel";
import UrgencyBadge from "./UrgencyBadge";
import SourceChip from "./SourceChip";
import RiskIcons from "./RiskIcons";
import { Card, Highlight } from "./Primitives";

export default function AnswerCard({ answer, readAloud }) {
  if (!answer) return null;
  return (
    <article className="answer-card card card-featured" aria-live="polite">
      <div className="answer-heading">
        <h2><Highlight>What we found</Highlight></h2>
        <UrgencyBadge urgency={answer.urgency} />
      </div>
      <div className="answer-grid">
        <Card variant="numbered" number="01" title="Short summary"><p>{answer.summary}</p></Card>
        <Card variant="numbered" number="02" title="What this could mean"><p>{answer.meaning}</p></Card>
        <Card variant="numbered" number="03" title="What you can do now"><p>{answer.now}</p></Card>
        <Card variant="numbered" number="04" title="When to get help"><p>{answer.help}</p></Card>
        <Card variant="numbered" number="05" title="Sources">
          <div className="source-list">
            {answer.sources?.map((source) => <SourceChip key={source.url} source={source} />)}
          </div>
        </Card>
      </div>
      {answer.risk_icons?.length > 0 && <RiskIcons items={answer.risk_icons} />}
      <TrustPanel answer={answer} />
      <button type="button" className="secondary" onClick={() => readAloud([
        answer.summary, answer.meaning, answer.now, answer.help,
      ].join(". "))}>Read this aloud</button>
    </article>
  );
}
