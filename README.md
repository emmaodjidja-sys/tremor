# TREMOR

**Threat Recognition and Early Monitoring for Operational Response**

Conflict early warning system for the Sahel. Ingests ACLED conflict event data, detects composite co-occurrence of multiple violence types in the same district-week, classifies alert severity, and provides decision support for programme managers in conflict-affected areas.

## Research Foundation

Analysis of 100,184 ACLED events across 13 countries (2010-2025):
- **8.8x** district identification (CONFIRMED): co-occurrence districts average 8.8 times the Sahel-wide baseline attack rate
- **1.2x** temporal escalation (PROVISIONAL): signal week shows elevated violence vs pre-signal corridor
- **13,984** composite district-weeks detected at threshold >= 2

## Architecture

Three-layer model: DETECT / ALERT / RESPOND

- **L1 (DETECT):** Python pipeline — ACLED ingestion, composite detection, lead-lag analysis
- **L2 (ALERT):** Supabase — authenticated dashboard, severity classification, notifications
- **L3 (RESPOND):** Decision briefs, response tracking, contamination-aware validation

## Setup

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup.

## License

MIT — See [LICENSE](LICENSE).

---

*PRAXIS AI for Good Lab | emmanuelneneodjidja.org/praxis*
