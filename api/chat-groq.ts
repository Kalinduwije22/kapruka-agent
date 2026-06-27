// Vercel Edge Function: /api/chat-groq
// Same job as /api/chat, but calls Groq's OpenAI-compatible Responses API with
// the Kapruka MCP attached. Free/fast tier for testing. Needs GROQ_API_KEY.
//
// Flip src/lib/provider.ts to "groq" to route the app here.

export const config = { runtime: "edge" };

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const apiKey = (globalThis as any).process?.env?.GROQ_API_KEY;
  if (!apiKey) return json({ error: "Server is missing GROQ_API_KEY." }, 500);

  let body: { messages?: IncomingMessage[]; system?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const messages = (body.messages ?? []).filter(
    (m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
  );
  if (messages.length === 0) return json({ error: "No messages provided." }, 400);

  const payload = {
    // Documented MCP-capable Groq model. Try another (e.g. a Llama variant) by
    // changing this string — bigger models tend to handle Sinhala better.
    model: "openai/gpt-oss-120b",
    instructions: body.system ?? "",
    input: messages,
    tools: [
      {
        type: "mcp",
        server_label: "kapruka",
        server_url: "https://mcp.kapruka.com/mcp",
        // If a run ever pauses asking for tool approval, add: require_approval: "never"
      },
    ],
  };

  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/responses", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      const detail = data?.error?.message || upstream.statusText || "Upstream error";
      return json({ error: `Groq API: ${detail}` }, upstream.status);
    }

    // Hand the raw Responses output to the client (parsed by parseResponseGroq.ts).
    return json({ output: data.output ?? [], output_text: data.output_text ?? "" }, 200);
  } catch (err) {
    return json({ error: `Request failed: ${(err as Error).message}` }, 502);
  }
}

function json(obj: unknown, status: number): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json" },
  });
}
