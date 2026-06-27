// Vercel Edge Function: /api/chat
// Calls the Anthropic Messages API with the Kapruka MCP attached server-side.
// ANTHROPIC_API_KEY lives ONLY here (server env var) — never sent to the client.

export const config = { runtime: "edge" };

const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 1500;
const MAX_MESSAGES = 40;            // reject overly long histories
const MAX_TOTAL_CHARS = 100_000;    // reject oversized payloads
const RATE_LIMIT = 20;              // requests per window per IP (best-effort)
const RATE_WINDOW_MS = 60_000;

interface IncomingMessage { role: "user" | "assistant"; content: string; }

// Best-effort in-memory limiter. NOTE: Edge instances are ephemeral and
// distributed, so this throttles per-instance only. For hard limits use durable
// storage (Vercel KV / Upstash). It still blunts a single hot instance.
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear(); // crude memory guard
  return arr.length > RATE_LIMIT;
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const apiKey = (globalThis as any).process?.env?.ANTHROPIC_API_KEY;
  if (!apiKey) return json({ error: "The server isn't configured yet. Please try again shortly." }, 500);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) return json({ error: "You're sending messages a little fast — give me a moment and try again." }, 429);

  let body: { messages?: IncomingMessage[]; system?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }

  const messages = (body.messages ?? []).filter(
    (m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
  );
  if (messages.length === 0) return json({ error: "No message provided." }, 400);
  if (messages.length > MAX_MESSAGES) return json({ error: "This conversation is too long — start a new chat to continue." }, 413);
  const totalChars = messages.reduce((n, m) => n + m.content.length, 0) + (body.system?.length ?? 0);
  if (totalChars > MAX_TOTAL_CHARS) return json({ error: "That message is too large to process." }, 413);

  const payload = {
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: body.system ?? "",
    messages,
    mcp_servers: [{ type: "url", url: "https://mcp.kapruka.com/mcp", name: "kapruka" }],
    tools: [{ type: "mcp_toolset", mcp_server_name: "kapruka" }],
  };

  try {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 60_000); // hard timeout so the UI never hangs
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "mcp-client-2025-11-20",
      },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(timeout));

    const data = await upstream.json();
    if (!upstream.ok) return json({ error: friendlyError(data, upstream.status) }, upstream.status);
    return json({ content: data.content ?? [] }, 200);
  } catch (err) {
    const aborted = (err as Error).name === "AbortError";
    return json({ error: aborted ? "That took too long — please try again." : "I couldn't reach the store just now. Please try again." }, 502);
  }
}

// Map raw upstream errors to calm, user-facing text (no scary internals).
function friendlyError(data: any, status: number): string {
  const msg = String(data?.error?.message ?? "").toLowerCase();
  if (msg.includes("credit balance") || msg.includes("too low")) {
    return "Sera is briefly unavailable. Please try again a little later.";
  }
  if (status === 429) return "We're a bit busy right now — please try again in a moment.";
  if (status === 401 || status === 403) return "The server isn't configured correctly yet.";
  return "Something went wrong on our side. Please try again.";
}

function json(obj: unknown, status: number): Response {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
}
