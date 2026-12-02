export default function RiskIcons({ items }) {
  return (
    <section className="risk-icons" aria-label="Risk explanation">
      <h3>Risk in simple terms</h3>
      {items.map((item) => (
        <div className="risk-row" key={item.label}>
          <span className="risk-dot risk-affected" aria-hidden="true">●</span>
          <p><strong>{item.label}</strong> {item.description}</p>
        </div>
      ))}
    </section>
  );
}
