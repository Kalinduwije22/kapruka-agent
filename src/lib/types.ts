// ── Shared types ───────────────────────────────────────────────────────────

export type Role = "user" | "assistant";

export interface Product {
  id: string;
  name: string;
  price: string;
  image?: string;
  images?: string[];
  url?: string;
  note?: string;
}

export interface OrderInfo {
  orderNumber?: string;
  payUrl?: string;
  total?: string;
}

export interface DeliveryQuote {
  city?: string;
  date?: string;
  deliverable?: boolean;
  rate?: string;
  perishable?: string;
}

// A tracking result from kapruka_track_order.
export interface TrackStep {
  label: string;
  time?: string;
  done?: boolean;
}
export interface TrackingInfo {
  orderNumber?: string;
  status?: string;
  recipient?: string;
  items?: string[];
  steps?: TrackStep[];
}

export interface ParsedTurn {
  text: string;
  products: Product[];
  order: OrderInfo | null;
  delivery: DeliveryQuote | null;
  tracking: TrackingInfo | null;
}

export interface ChatMessage {
  id: string;
  role: Role;
  text: string;
  products?: Product[];
  order?: OrderInfo | null;
  delivery?: DeliveryQuote | null;
  tracking?: TrackingInfo | null;
}

export interface ApiMessage { role: Role; content: string; }

// ── Anthropic content blocks (subset) ──────────────────────────────────────
export interface TextBlock { type: "text"; text: string; }
export interface McpToolUseBlock { type: "mcp_tool_use"; id?: string; name?: string; server_name?: string; input?: unknown; }
export interface McpToolResultBlock { type: "mcp_tool_result"; tool_use_id?: string; is_error?: boolean; content?: Array<{ type: string; text?: string }>; }
export type ContentBlock = TextBlock | McpToolUseBlock | McpToolResultBlock | { type: string; [k: string]: unknown };
