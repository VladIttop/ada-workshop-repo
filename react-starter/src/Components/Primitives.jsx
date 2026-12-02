import React from "react";

export function Highlight({ children }) {
  return <mark className="highlight">{children}</mark>;
}

export function Section({ eyebrow, title, id, children, className = "" }) {
  return (
    <section className={`section ${className}`} aria-labelledby={id}>
      {eyebrow && <p className="section-eyebrow">{eyebrow}</p>}
      <div className="section-rule" aria-hidden="true" />
      {title && <h2 id={id} className="section-title">{title}</h2>}
      {children}
    </section>
  );
}

export function Card({ variant = "default", number, title, children, className = "" }) {
  return (
    <article className={`card card-${variant} ${className}`}>
      {number && <span className="card-number" aria-hidden="true">{number}</span>}
      {title && <h3>{title}</h3>}
      {number && <span className="card-divider" aria-hidden="true" />}
      {children}
    </article>
  );
}

export function Stat({ value, label, emphasize = false }) {
  return (
    <div className={`stat ${emphasize ? "stat-emphasize" : ""}`}>
      <span className="stat-ring" aria-hidden="true">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export function PillBar({ label, value, emphasize = false }) {
  return (
    <div className={`pill-bar ${emphasize ? "pill-bar-emphasize" : ""}`} role="img" aria-label={label}>
      <span>{label}</span>
      {value && <strong>{value}</strong>}
    </div>
  );
}

export function Chip({ children, selected = false, className = "", ...props }) {
  return (
    <button type="button" className={`chip ${selected ? "chip-selected" : ""} ${className}`} {...props}>
      {selected && <span aria-hidden="true">✓ </span>}
      {children}
    </button>
  );
}
