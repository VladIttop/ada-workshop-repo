import { BrowserRouter, Navigate, Link, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import AskPage from "./Views/AskPage";
import CheckPage from "./Views/CheckPage";
import "./App.css";

const API = process.env.REACT_APP_API_URL || "http://localhost:8080";

export { API };

function App() {
  const [prefs, setPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("trustcheck-preferences")) || {
        readingLevel: "Simple",
        textSize: "normal",
        highContrast: false,
      };
    } catch {
      return { readingLevel: "Simple", textSize: "normal", highContrast: false };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("trustcheck-preferences", JSON.stringify(prefs));
    } catch {
      // The app still works if storage is unavailable.
    }
  }, [prefs]);

  return (
    <BrowserRouter>
      <div className={`app text-${prefs.textSize} ${prefs.highContrast ? "high-contrast" : ""}`}>
        <a className="skip-link" href="#main">Skip to main content</a>
        <header className="site-header">
          <Link className="brand" to="/" aria-label="TrustCheck Health home">
            <span aria-hidden="true">+</span> TrustCheck Health
          </Link>
          <nav aria-label="Main navigation">
            <Link to="/">Ask</Link>
            <Link to="/check">Check</Link>
          </nav>
        </header>
        <main id="main">
          <Routes>
            <Route path="/" element={<AskPage prefs={prefs} setPrefs={setPrefs} />} />
            <Route path="/check" element={<CheckPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer>
          <p><strong>Need urgent help?</strong> Call <a href="tel:999">999</a>. For urgent advice use <a href="tel:111">NHS 111</a>.</p>
          <p>General information only. This app does not diagnose or replace professional care.</p>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
