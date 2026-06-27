import type { DeliveryQuote, OrderInfo, ParsedTurn, Product, TrackingInfo } from "./types";
import { productsFromText, orderFromText, deliveryFromText, trackingFromText, dedupeProducts } from "./normalize";

interface GroqResponse { output?: any[]; output_text?: string; }

export function parseTurnGroq(data: GroqResponse): ParsedTurn {
  const output = Array.isArray(data.output) ? data.output : [];
  const textParts: string[] = [];
  const products: Product[] = [];
  let order: OrderInfo | null = null;
  let delivery: DeliveryQuote | null = null;
  let tracking: TrackingInfo | null = null;

  for (const item of output) {
    const type = String(item?.type ?? "");
    if (type === "message" || type === "output_message") textParts.push(extractMessageText(item));
    if (type.includes("mcp_call") || type.includes("mcp_tool_call") || type.includes("tool_call")) {
      const raw = extractToolOutput(item);
      if (raw) {
        products.push(...productsFromText(raw));
        order = orderFromText(raw) || order;
        delivery = deliveryFromText(raw) || delivery;
        tracking = trackingFromText(raw) || tracking;
      }
    }
  }

  let text = textParts.filter(Boolean).join("\n\n").trim();
  if (!text && typeof data.output_text === "string") text = data.output_text.trim();
  return { text, products: dedupeProducts(products), order, delivery, tracking };
}

function extractMessageText(item: any): string {
  const content = item?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((c) => (typeof c?.text === "string" ? c.text : "")).filter(Boolean).join("");
  return "";
}

function extractToolOutput(item: any): string | null {
  const out = item?.output ?? item?.result;
  if (out == null) return null;
  if (typeof out === "string") return out;
  if (Array.isArray(out)) {
    const parts = out.map((o) => (typeof o === "string" ? o : typeof o?.text === "string" ? o.text : "")).filter(Boolean);
    return parts.length ? parts.join("\n") : null;
  }
  if (typeof out === "object") {
    if (typeof out.text === "string") return out.text;
    try { return JSON.stringify(out); } catch { return null; }
  }
  return null;
}
