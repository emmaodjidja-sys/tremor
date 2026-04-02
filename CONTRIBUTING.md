# Contributing to TREMOR

## Development Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- Git

### Pipeline

```bash
cd pipeline
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
```

### Run Pipeline

```bash
cd pipeline
python pipeline.py path/to/ACLED_Data.csv
```

### Run Tests

```bash
cd pipeline
python -m pytest tests/ -v
```

### Environment Variables
Copy `.env.example` to `.env` and fill in values. Never commit `.env`.

## Code Style
- Python: PEP 8, no type annotations on validated code
- TypeScript: ESLint + Prettier (dashboard)
- No emoji in UI — Lucide icons only
- No border-radius > 2px on panels

## Security
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code
- HMAC-verify all webhook payloads
- No phone numbers in sentinel_observations
- No ethnic labels in any output
