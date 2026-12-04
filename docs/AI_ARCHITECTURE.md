# AI architecture

AI is off unless ENABLE_PAID_AI is true and OPENAI_API_KEY and OPENAI_MODEL are supplied. The adapter sends one user-selected skills or projects section plus confirmed requirement phrases using a bounded structured request. It returns a permutation of the existing lines. Invalid permutations fail validation, and a successful suggestion still requires explicit user acceptance and a separate save. The provider cannot return new resume text into a saved version.

The service reserves up to five requests per owner and 100 across the platform in a rolling 24-hour period. It records status, model, latency and reported token counts. Calls time out and have no automatic retry. The independent project workflow also has a PostgreSQL worker for per-suggestion regeneration. It validates evidence IDs and wording against server-generated options. Live OpenAI validation and broader grounded rewrite strategies remain open.
