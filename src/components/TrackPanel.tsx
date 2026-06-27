import { useState } from "react";

// Lets a customer check where their gift is. Sends the order number to Sera,
// who calls kapruka_track_order and the result renders as a tracking card.
export function TrackPanel({ onTrack }: { onTrack: (msg: string) => void }) {
  const [num, setNum] = useState("");
  const submit = () => {
    const n = num.trim();
    if (!n) return;
    onTrack(`Where is my order? Please track order number ${n}.`);
  };
  return (
    <section className="panel">
      <h2 className="panel__title">Track an order</h2>
      <div className="delivery">
        <label className="field">
          <span className="field__label">Order number</span>
          <input
            className="field__input"
            type="text"
            placeholder="e.g. KAP123456"
            value={num}
            onChange={(e) => setNum(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </label>
        <button className="delivery__btn" onClick={submit} disabled={!num.trim()}>
          📦 Track my order
        </button>
      </div>
    </section>
  );
}
