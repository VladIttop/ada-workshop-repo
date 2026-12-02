import { Chip } from "./Primitives";

export default function ReadingControls({ prefs, setPrefs }) {
  const levels = ["Simple", "Standard", "Detailed"];
  return (
    <fieldset className="reading-controls">
      <legend>Reading controls</legend>
      <div>
        <span id="level-label">Reading level</span>
        <div className="segmented" aria-labelledby="level-label">
          {levels.map((level) => (
            <Chip
              key={level}
              selected={prefs.readingLevel === level}
              aria-pressed={prefs.readingLevel === level}
              onClick={() => setPrefs({ ...prefs, readingLevel: level })}
            >
              {level}
            </Chip>
          ))}
        </div>
      </div>
      <label>
        Text size
        <select
          value={prefs.textSize}
          onChange={(event) => setPrefs({ ...prefs, textSize: event.target.value })}
        >
          <option value="normal">Normal</option>
          <option value="large">Large</option>
          <option value="extra">Extra large</option>
        </select>
      </label>
      <label className="check-control">
        <input
          type="checkbox"
          checked={prefs.highContrast}
          onChange={(event) => setPrefs({ ...prefs, highContrast: event.target.checked })}
        />
        High contrast
      </label>
    </fieldset>
  );
}
