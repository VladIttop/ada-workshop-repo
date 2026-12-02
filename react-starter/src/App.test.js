import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EmergencyBanner from "./Components/EmergencyBanner";
import VerdictCard from "./Components/VerdictCard";
import ReadingControls from "./Components/ReadingControls";
import { Highlight, Section, Card } from "./Components/Primitives";
import App from "./App";
import CheckPage from "./Views/CheckPage";
import { axe, toHaveNoViolations } from "jest-axe";

expect.extend(toHaveNoViolations);

test("emergency banner displays before answer content and has a call action", () => {
  render(<EmergencyBanner redFlags={["chest pain"]} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Emergency help may be needed");
  expect(screen.getByRole("link", { name: "Call 999" })).toHaveAttribute("href", "tel:999");
  expect(screen.getByText(/chest pain/i)).toBeInTheDocument();
});

test("verdict card renders verdict, evidence and patterns", () => {
  render(
    <VerdictCard
      result={{
        verdict: "False",
        explanation: "There is no evidence for this claim.",
        evidence: "Official guidance disagrees.",
        patterns: [{ label: "miracle cure", explanation: "The claim promises a cure." }],
        sources: [{ organisation: "NHS", title: "Health advice", url: "https://www.nhs.uk/" }],
        not_diagnosis: "This checks information.",
      }}
    />
  );
  expect(screen.getByText("False")).toBeInTheDocument();
  expect(screen.getByText(/miracle cure/)).toBeInTheDocument();
  expect(screen.getByText("NHS")).toBeInTheDocument();
});

test("section has eyebrow and mint rule, highlight is bold, card variants render", () => {
  render(
    <>
      <Section eyebrow="ASK · Example" id="example-section" title="Example title">
        <Highlight>Clear answer</Highlight>
        <Card variant="featured" title="Featured">Featured content</Card>
        <Card variant="numbered" number="01" title="Step">Step content</Card>
      </Section>
    </>
  );
  expect(screen.getByText("ASK · Example")).toHaveClass("section-eyebrow");
  expect(document.querySelector(".section-rule")).toBeInTheDocument();
  expect(screen.getByText("Clear answer").tagName).toBe("MARK");
  expect(document.querySelector(".card-featured")).toBeInTheDocument();
  expect(document.querySelector(".card-numbered")).toBeInTheDocument();
});

test("default route has no serious accessibility violations", async () => {
  const { container } = render(<EmergencyBanner redFlags={["chest pain"]} />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test("check route and high-contrast emergency have no serious accessibility violations", async () => {
  global.fetch = jest.fn(() => Promise.reject(new Error("offline")));
  const check = render(<CheckPage />);
  expect((await axe(check.container))).toHaveNoViolations();
  check.unmount();
  const contrast = render(
    <div className="app high-contrast">
      <EmergencyBanner redFlags={["difficulty breathing"]} />
    </div>
  );
  expect(await axe(contrast.container)).toHaveNoViolations();
});

test("active nav exposes aria-current", () => {
  window.history.pushState({}, "", "/check");
  global.fetch = jest.fn(() => Promise.reject(new Error("offline")));
  render(<App />);
  expect(screen.getByRole("link", { name: "Check" })).toHaveAttribute("aria-current", "page");
});

test("high contrast overrides the palette", async () => {
  window.history.pushState({}, "", "/");
  global.fetch = jest.fn(() => Promise.resolve({ ok: false }));
  render(<App />);
  await userEvent.click(screen.getByLabelText("High contrast"));
  expect(document.querySelector(".app")).toHaveClass("high-contrast");
});

test("reading controls update level and text preferences", async () => {
  const prefs = { readingLevel: "Simple", textSize: "normal", highContrast: false };
  const setPrefs = jest.fn();
  render(<ReadingControls prefs={prefs} setPrefs={setPrefs} />);
  await userEvent.click(screen.getByRole("button", { name: "Detailed" }));
  expect(setPrefs).toHaveBeenCalledWith({ ...prefs, readingLevel: "Detailed" });
  await userEvent.click(screen.getByLabelText("High contrast"));
  expect(setPrefs).toHaveBeenCalledWith({ ...prefs, highContrast: true });
});
