const labels = { "Self-care": "✓ Self-care", "See GP": "• See GP", "Urgent": "⚠ Urgent", "Emergency": "⚠ Emergency" };
export default function UrgencyBadge({ urgency }) {
  return <span className={`urgency urgency-${urgency.toLowerCase().replace(" ", "-")}`}><span aria-hidden="true">●</span> {labels[urgency] || urgency}</span>;
}
