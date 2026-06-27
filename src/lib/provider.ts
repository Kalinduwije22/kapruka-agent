// ── Provider switch ──────────────────────────────────────────────────────────
// This app runs on the Anthropic API (Claude Sonnet 4.6) — best Sinhala and
// reliable MCP tool calls. The Groq path remains only as an experiment; leaving
// this as "anthropic" is the supported configuration.
//   "anthropic" → /api/chat       (needs ANTHROPIC_API_KEY)
//   "groq"      → /api/chat-groq   (experimental; needs GROQ_API_KEY)

export const PROVIDER: "anthropic" | "groq" = "anthropic";
