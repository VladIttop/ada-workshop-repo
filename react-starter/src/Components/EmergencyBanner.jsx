export default function EmergencyBanner({ redFlags }) {
  return (
    <section className="emergency-banner" role="alert" tabIndex="-1">
      <h2>Emergency help may be needed</h2>
      {redFlags?.length > 0 && <p>Signs detected: {redFlags.join(", ")}</p>}
      <p><strong>Call 999</strong> now if someone is in immediate danger.</p>
      <p>Use <strong>NHS 111</strong> for urgent advice. For emotional crisis, Samaritans is <strong>116 123</strong>.</p>
      <a className="call-button" href="tel:999">Call 999</a>
    </section>
  );
}
