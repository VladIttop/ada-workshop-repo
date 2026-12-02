# TrustCheck Health

TrustCheck Health is a free, no-login UK health information prototype. It has exactly two pages: an Ask page at `/` and a misinformation Check page at `/check`.

> **Prominent limitation:** the curated content and heuristics have not been clinically reviewed. This prototype must not be used as a medical device or replace NHS 111, a GP or emergency care.

## Project structure

- `react-starter/` - Create React App frontend
- `python-starter/` - FastAPI backend
- `python-starter/data/knowledge_base.json` - 26 health topics
- `python-starter/data/myths.json` - 15 myth cards
- `DESIGN_DECISIONS.txt` - non-technical and technical presentation record

## Run the app

Terminal 1:
```bash
cd python-starter
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cd src
uvicorn fastapiproject.main:app --reload --port 8080
```

Terminal 2:
```bash
cd react-starter
npm install
npm start
```

Open `http://localhost:3000`.

## Tests

Backend:
```bash
cd python-starter
source .venv/bin/activate
python3 -m pytest tests/test_trustcheck.py -q
```

Frontend:
```bash
cd react-starter
npm test -- --watchAll=false
npm run build
```

## API

- `POST /api/ask`
- `POST /api/check`
- `GET /api/myths`
- `GET /api/sources`
- `GET /api/health`
- `POST /api/report`

Ask accepts `{"question":"...", "reading_level":"Simple|Standard|Detailed"}`.
Check accepts `{"claim":"..."}`.

## Optional LLM

Copy `python-starter/.env.example` to `.env` and set `LLM_REWRITE_API_KEY` and `LLM_REWRITE_URL` for an approved compatible JSON API. The app prompts the model with retrieved passages only, requires JSON, validates the result and falls back to deterministic text on failure or no key.

## Architecture

The Ask flow sanitises input, detects emergency red flags, retrieves a BM25 match, optionally rewrites retrieved text and validates required fields. The Check flow detects transparent misinformation patterns and matches claims to the curated myth cards. The frontend stores only text-size, contrast and reading preferences in localStorage.

## Adding content

Edit `python-starter/data/knowledge_base.json` for health topics. Every entry needs `id`, `topic`, `plain_language_summary`, `detailed_content`, `urgency`, `red_flag_notes`, `source`, `last_reviewed`, `source_tier` and `keywords`. Add NHS, NICE, WHO or another named trusted source and paraphrase rather than copy text.

Edit `python-starter/data/myths.json` for myth cards using the same review process.

## Limitations and safety

- This is a small, English-only, UK-focused prototype.
- Emergency detection can miss unusual wording.
- BM25 can miss paraphrases or retrieve the wrong topic.
- Misinformation heuristics are simple and do not prove truth.
- The knowledge base needs clinical review and regular updates.

## Styling

The visual identity uses plain CSS and the existing CRA toolchain. Token values and contrast rationale live in `react-starter/src/design-tokens.css`. Shared editorial primitives live in `react-starter/src/Components/Primitives.jsx`: `Section`, `Card`, `Stat`, `PillBar`, `Highlight`, and `Chip`.

Add a component by reusing these primitives and the existing CSS classes rather than introducing a UI framework or separate style system. Keep Arial/system-font typography, dark espresso surfaces, cream text and mint accents. Use the numbered `Card variant="numbered"` pattern for structured answer and verification steps. Active navigation uses `aria-current="page"`.
