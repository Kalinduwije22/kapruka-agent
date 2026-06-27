import type { TrackingInfo } from "../lib/types";

export function TrackingCard({ info }: { info: TrackingInfo }) {
  return (
    <div className="track">
      <div className="track__head">
        <span className="track__icon" aria-hidden>📦</span>
        <div>
          <p className="track__title">
            {info.status ? info.status : "Order update"}
            {info.orderNumber ? <span className="track__num"> · #{info.orderNumber}</span> : null}
          </p>
          {info.recipient && <p className="track__meta">To {info.recipient}</p>}
        </div>
      </div>

      {info.items && info.items.length > 0 && (
        <p className="track__items">{info.items.join(", ")}</p>
      )}

      {info.steps && info.steps.length > 0 && (
        <ol className="timeline">
          {info.steps.map((s, i) => (
            <li key={i} className={`timeline__step ${s.done ? "is-done" : ""}`}>
              <span className="timeline__dot" aria-hidden />
              <div className="timeline__body">
                <span className="timeline__label">{s.label}</span>
                {s.time && <span className="timeline__time">{s.time}</span>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
