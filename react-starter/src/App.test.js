import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EmergencyBanner from "./Components/EmergencyBanner";
import VerdictCard from "./Components/VerdictCard";
import ReadingControls from "./Components/ReadingControls";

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
  expect(screen.getByText(/Verdict: False/)).toBeInTheDocument();
  expect(screen.getByText(/miracle cure/)).toBeInTheDocument();
  expect(screen.getByText("NHS")).toBeInTheDocument();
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
