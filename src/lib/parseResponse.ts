import type { ContentBlock, DeliveryQuote, McpToolResultBlock, OrderInfo, ParsedTurn, Product, TrackingInfo } from "./types";
import { productsFromText, orderFromText, deliveryFromText, trackingFromText, dedupeProducts } from "./normalize";

export function parseTurn(content: ContentBlock[]): ParsedTurn {
  const text = content
    .filter((b): b is { type: "text"; text: string } => b.type === "text" && typeof (b as any).text === "string")
    .map((b) => b.text)
    .join("\n\n")
    .trim();

  const products: Product[] = [];
  let order: OrderInfo | null = null;
  let delivery: DeliveryQuote | null = null;
  let tracking: TrackingInfo | null = null;

  for (const block of content) {
    if (block.type !== "mcp_tool_result") continue;
    const raw = extractResultText(block as McpToolResultBlock);
    if (!raw) continue;
    products.push(...productsFromText(raw));
    order = orderFromText(raw) || order;
    delivery = deliveryFromText(raw) || delivery;
    tracking = trackingFromText(raw) || tracking;
  }

  return { text, products: dedupeProducts(products), order, delivery, tracking };
}

function extractResultText(block: McpToolResultBlock): string | null {
  if (!block.content || !Array.isArray(block.content)) return null;
  const parts = block.content.map((c) => (typeof c.text === "string" ? c.text : "")).filter(Boolean);
  return parts.length ? parts.join("\n") : null;
}
