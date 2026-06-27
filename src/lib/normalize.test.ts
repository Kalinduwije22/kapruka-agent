import { describe, it, expect } from "vitest";
import { productsFromText, deliveryFromText, orderFromText, trackingFromText, formatPrice } from "./normalize";

describe("productsFromText — real Kapruka search schema", () => {
  const raw = JSON.stringify({
    results: [
      {
        id: "P1",
        name: "White Pink Mixed Bloom Flower Arrangement",
        summary: "Fresh pink roses",
        price: { amount: 5450, currency: "LKR" },
        in_stock: true,
        stock_level: "in_stock",
        image_url: "https://img.kapruka.com/p1.jpg",
        category: { id: "c1", name: "Flowers", slug: "flowers" },
        url: "https://kapruka.com/p1",
      },
    ],
    next_cursor: null,
  });

  it("maps nested price.amount into a formatted Rs. string", () => {
    const [p] = productsFromText(raw);
    expect(p.price).toBe("Rs. 5,450");
  });
  it("maps name, image_url, url, and nested category.name", () => {
    const [p] = productsFromText(raw);
    expect(p.name).toContain("White Pink");
    expect(p.image).toBe("https://img.kapruka.com/p1.jpg");
    expect(p.url).toBe("https://kapruka.com/p1");
    expect(p.note).toBe("Flowers");
  });
  it("flags out-of-stock items", () => {
    const oos = JSON.stringify({ results: [{ id: "x", name: "Sold Out Cake", price: { amount: 100, currency: "LKR" }, in_stock: false }] });
    expect(productsFromText(oos)[0].note).toBe("Currently out of stock");
  });
  it("returns [] for non-product JSON", () => {
    expect(productsFromText(JSON.stringify({ foo: "bar" }))).toEqual([]);
  });
});

describe("deliveryFromText", () => {
  it("reads deliverable + rate + perishable", () => {
    const raw = JSON.stringify({ city: "Kandy", deliverable: true, delivery_charge: 350, perishable_warning: "Cake is perishable" });
    const q = deliveryFromText(raw)!;
    expect(q.deliverable).toBe(true);
    expect(q.city).toBe("Kandy");
    expect(q.rate).toBe("Rs. 350");
    expect(q.perishable).toContain("perishable");
  });
  it("does not misfire on a product object", () => {
    expect(deliveryFromText(JSON.stringify({ name: "X", price: { amount: 1 } }))).toBeNull();
  });
});

describe("orderFromText", () => {
  it("reads pay link + order number + total", () => {
    const raw = JSON.stringify({ order_number: "KAP123", pay_url: "https://pay.kapruka.com/x", total: 5800, currency: "LKR" });
    const o = orderFromText(raw)!;
    expect(o.orderNumber).toBe("KAP123");
    expect(o.payUrl).toContain("pay.kapruka.com");
    expect(o.total).toBe("Rs. 5,800");
  });
  it("requires a pay link", () => {
    expect(orderFromText(JSON.stringify({ order_number: "X" }))).toBeNull();
  });
});

describe("trackingFromText", () => {
  it("reads status, recipient, items, and a timeline", () => {
    const raw = JSON.stringify({
      order_number: "KAP123",
      status: "Out for delivery",
      recipient: { name: "Amma" },
      items: [{ name: "Red Roses" }],
      timeline: [
        { label: "Order placed", time: "10:00", done: true },
        { label: "Out for delivery", time: "14:00", done: true },
      ],
    });
    const t = trackingFromText(raw)!;
    expect(t.status).toBe("Out for delivery");
    expect(t.recipient).toBe("Amma");
    expect(t.items).toEqual(["Red Roses"]);
    expect(t.steps).toHaveLength(2);
    expect(t.steps![0].label).toBe("Order placed");
  });
  it("ignores create-order results (has pay link)", () => {
    expect(trackingFromText(JSON.stringify({ status: "x", pay_url: "y" }))).toBeNull();
  });
});

describe("formatPrice", () => {
  it("formats numbers with Rs. and thousands separators", () => {
    expect(formatPrice(12560, "LKR")).toBe("Rs. 12,560");
  });
  it("passes through already-formatted strings", () => {
    expect(formatPrice("Rs. 999")).toBe("Rs. 999");
  });
});
