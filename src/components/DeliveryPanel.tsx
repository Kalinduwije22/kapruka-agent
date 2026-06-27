import { useState } from "react";

// Delivery-checker widget. Composes a natural-language question and hands it to
// Sera, who resolves the city (kapruka_list_delivery_cities) and checks
// availability + rate (kapruka_check_delivery). No extra backend needed.

export function DeliveryPanel({ onCheck }: { onCheck: (msg: string) => void }) {
  const [city, setCity] = useState("");
  const [date, setDate] = useState("");
  const today = new Date().toISOString().split("T")[0];

  const submit = () => {
    const c = city.trim();
    if (!c) return;
    const when = date ? ` on ${date}` : "";
    onCheck(`Can you deliver to ${c}${when}? What's the delivery charge?`);
  };

  return (
    <section className="panel">
      <h2 className="panel__title">Check delivery</h2>
      <div className="delivery">
        <label className="field">
          <span className="field__label">City / town</span>
          <input
            className="field__input"
            type="text"
            placeholder="e.g. Maharagama, Kandy, මහනුවර"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </label>
        <label className="field">
          <span className="field__label">Delivery date (optional)</span>
          <input
            className="field__input"
            type="date"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button className="delivery__btn" onClick={submit} disabled={!city.trim()}>
          🚚 Check delivery
        </button>
      </div>
    </section>
  );
}
