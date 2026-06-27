import type { DeliveryQuote, OrderInfo, Product, TrackingInfo, TrackStep } from "./types";

// Shared, provider-agnostic normalizers. Given the raw text of ONE MCP tool
// result, extract product cards, an order pay-link, or a delivery quote.
// ⚠️ ADJUST ZONE: tweak field-name lists once you see real Kapruka MCP output.

export function productsFromText(raw: string): Product[] {
  const data = tryParseJson(raw);
  if (data == null) return [];
  return collectProducts(data);
}

export function orderFromText(raw: string): OrderInfo | null {
  const data = tryParseJson(raw);
  if (data == null) return null;
  return normalizeOrder(data);
}

export function deliveryFromText(raw: string): DeliveryQuote | null {
  const data = tryParseJson(raw);
  if (data == null) return null;
  return normalizeDelivery(data);
}

export function trackingFromText(raw: string): TrackingInfo | null {
  const data = tryParseJson(raw);
  if (data == null) return null;
  return normalizeTracking(data);
}

export function dedupeProducts(products: Product[]): Product[] {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const p of products) {
    const key = p.id || p.name;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

// ── internals ────────────────────────────────────────────────────────────────

function tryParseJson(raw: string): unknown {
  const trimmed = raw.trim();
  const direct = safeJson(trimmed);
  if (direct != null) return direct;
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) {
    const inner = safeJson(fence[1].trim());
    if (inner != null) return inner;
  }
  const span = trimmed.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (span) return safeJson(span[1]);
  return null;
}

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}

function collectProducts(data: unknown): Product[] {
  const list = findArray(data, ["products", "results", "items", "data", "hits"]);
  if (!list) return [];
  return list.map(normalizeOneProduct).filter((p): p is Product => p !== null);
}

function findArray(data: unknown, keys: string[]): any[] | null {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(obj[k])) return obj[k] as any[];
    }
    for (const v of Object.values(obj)) {
      if (v && typeof v === "object") {
        const inner = findArray(v, keys);
        if (inner) return inner;
      }
    }
  }
  return null;
}

function normalizeOneProduct(raw: any): Product | null {
  if (!raw || typeof raw !== "object") return null;
  const id = pick(raw, ["id", "product_id", "productId", "sku", "code"]);
  const name = pick(raw, ["name", "title", "product_name", "productName"]);
  if (!name) return null;

  // Kapruka returns price as a nested object: { amount, currency }.
  // Fall back to a flat price for other shapes.
  let rawPrice: unknown;
  let currency: unknown = pick(raw, ["currency"]) || "Rs.";
  const priceObj = raw.price;
  if (priceObj && typeof priceObj === "object") {
    rawPrice = pick(priceObj, ["amount", "value"]);
    currency = pick(priceObj, ["currency"]) || currency;
  } else {
    rawPrice = pick(raw, ["price", "selling_price", "sellingPrice", "amount", "price_lkr"]);
  }
  const images = collectImages(raw);
  const url = pick(raw, ["url", "product_url", "productUrl", "link", "permalink"]);
  const inStock = raw.in_stock ?? raw.inStock ?? raw.available;
  const categoryRaw = raw.category;
  const category =
    categoryRaw && typeof categoryRaw === "object"
      ? pick(categoryRaw, ["name", "slug"])
      : pick(raw, ["category", "category_name"]);
  const note = inStock === false ? "Currently out of stock" : category ? String(category) : undefined;

  return {
    id: String(id ?? name),
    name: String(name),
    price: formatPrice(rawPrice, String(currency)),
    image: images[0],
    images: images.length > 1 ? images : undefined,
    url: url ? String(url) : undefined,
    note,
  };
}

// Gather every image we can find, de-duplicated, preserving order.
function collectImages(raw: any): string[] {
  const out: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === "string" && v && !out.includes(v)) out.push(v);
    else if (v && typeof v === "object") {
      const u = pick(v as any, ["url", "src", "image_url"]);
      if (typeof u === "string" && u && !out.includes(u)) out.push(u);
    }
  };
  const single = pick(raw, ["image", "image_url", "imageUrl", "thumbnail", "thumb", "photo"]);
  push(single);
  const arr = raw.images ?? raw.image_urls ?? raw.photos ?? raw.gallery;
  if (Array.isArray(arr)) arr.forEach(push);
  return out;
}

function normalizeOrder(data: unknown): OrderInfo | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, any>;
  const payUrl = pick(obj, [
    "pay_url", "payUrl", "payment_url", "paymentUrl",
    "pay_link", "payLink", "checkout_url", "checkoutUrl",
  ]);
  if (!payUrl) return null;
  const orderNumber = pick(obj, ["order_number", "orderNumber", "order_id", "orderId", "reference"]);
  const total = pick(obj, ["total", "total_amount", "grand_total", "amount"]);
  const currency = pick(obj, ["currency"]) || "Rs.";
  return {
    payUrl: String(payUrl),
    orderNumber: orderNumber ? String(orderNumber) : undefined,
    total: total != null ? formatPrice(total, String(currency)) : undefined,
  };
}

function normalizeDelivery(data: unknown): DeliveryQuote | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, any>;

  // Only treat as a delivery quote on a clear signal — avoids misfiring on products.
  const deliverableRaw = pick(obj, ["deliverable", "available", "can_deliver", "is_deliverable", "delivers"]);
  const feeRaw = pick(obj, ["delivery_charge", "delivery_fee", "delivery_rate", "delivery_cost", "deliveryCharge", "deliveryFee"]);
  if (deliverableRaw === undefined && feeRaw === undefined) return null;

  const deliverable =
    typeof deliverableRaw === "boolean" ? deliverableRaw
    : typeof deliverableRaw === "string" ? /^(true|yes|y|1|available)$/i.test(deliverableRaw)
    : feeRaw !== undefined ? true
    : undefined;

  const city = pick(obj, ["city", "location", "destination", "town"]);
  const date = pick(obj, ["delivery_date", "date", "deliveryDate"]);
  const currency = pick(obj, ["currency"]) || "Rs.";
  const perishable = pick(obj, ["perishable_warning", "perishable", "warning", "note"]);

  return {
    city: city ? String(city) : undefined,
    date: date ? String(date) : undefined,
    deliverable,
    rate: feeRaw != null ? formatPrice(feeRaw, String(currency)) : undefined,
    perishable:
      typeof perishable === "string" ? perishable
      : perishable === true ? "This item is perishable — same-day or next-day delivery recommended."
      : undefined,
  };
}

function normalizeTracking(data: unknown): TrackingInfo | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, any>;

  // A pay link means it's a create-order result, not a tracking result.
  if (pick(obj, ["pay_url", "payUrl", "payment_url", "checkout_url"])) return null;

  const events =
    obj.timeline ?? obj.events ?? obj.progress ?? obj.history ?? obj.tracking ?? obj.updates ?? obj.steps;
  const status = pick(obj, ["status", "order_status", "current_status", "state"]);
  const orderNumber = pick(obj, ["order_number", "orderNumber", "order_id", "orderId", "reference"]);

  // Only treat as tracking on a clear signal.
  if (!Array.isArray(events) && status === undefined) return null;
  if (!Array.isArray(events) && orderNumber === undefined) return null;

  const recipientRaw = obj.recipient;
  const recipient =
    recipientRaw && typeof recipientRaw === "object"
      ? pick(recipientRaw, ["name", "full_name"])
      : recipientRaw;

  const itemsRaw = obj.items ?? obj.products ?? obj.line_items;
  const items = Array.isArray(itemsRaw)
    ? itemsRaw
        .map((it) => (typeof it === "string" ? it : pick(it, ["name", "title", "product_name"])))
        .filter(Boolean)
        .map(String)
    : undefined;

  const steps: TrackStep[] | undefined = Array.isArray(events)
    ? events
        .map((e): TrackStep | null => {
          if (typeof e === "string") return { label: e, done: true };
          if (e && typeof e === "object") {
            const label = pick(e, ["label", "status", "name", "title", "stage", "description"]);
            if (!label) return null;
            const time = pick(e, ["time", "timestamp", "date", "at", "datetime"]);
            const doneRaw = e.done ?? e.completed ?? e.is_done ?? e.reached;
            return {
              label: String(label),
              time: time ? String(time) : undefined,
              done: typeof doneRaw === "boolean" ? doneRaw : true,
            };
          }
          return null;
        })
        .filter((s): s is TrackStep => s !== null)
    : undefined;

  return {
    orderNumber: orderNumber ? String(orderNumber) : undefined,
    status: status ? String(status) : undefined,
    recipient: recipient ? String(recipient) : undefined,
    items: items && items.length ? items : undefined,
    steps: steps && steps.length ? steps : undefined,
  };
}

function pick(obj: Record<string, any>, keys: string[]): unknown {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== "") return obj[k];
  }
  return undefined;
}

export function formatPrice(value: unknown, currency = "Rs."): string {
  if (value == null) return "";
  const cur = /rs|lkr/i.test(currency) ? "Rs." : currency;
  let num: number | null = null;
  if (typeof value === "number") num = value;
  else if (typeof value === "string") {
    if (/[a-z]/i.test(value)) return value.trim();
    const cleaned = value.replace(/[^0-9.]/g, "");
    if (cleaned) num = Number(cleaned);
  }
  if (num == null || Number.isNaN(num)) return String(value);
  return `${cur} ${num.toLocaleString("en-LK", { maximumFractionDigits: 0 })}`;
}
