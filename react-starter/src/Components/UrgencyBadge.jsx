const labels = { "Self-care": "House Self-care", "See GP": "Clinic See GP", "Urgent": "Clock Urgent", "Emergency": "Alert Emergency" };
export default function UrgencyBadge({ urgency }) {
  return <span className={`urgency urgency-${urgency.toLowerCase().replace(" ", "-")}`}><span aria-hidden="true">●</span> {labels[urgency] || urgency}</span>;
}
