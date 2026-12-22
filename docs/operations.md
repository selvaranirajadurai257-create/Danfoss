# Operations

Operational checks will include:

- Firebase connectivity and latest-record freshness
- Python monitor process health
- SQLite upload queue behavior
- Backend health and Groq rate limits
- Browser offline and stale-data states

The dashboard must distinguish unavailable sensor fields from valid zero values and must never fabricate live readings.
