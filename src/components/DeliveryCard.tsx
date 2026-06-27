import type { DeliveryQuote } from "../lib/types";

export function DeliveryCard({ quote }: { quote: DeliveryQuote }) {
  const no = quote.deliverable === false;
  return (
    <div className={`dquote ${no ? "dquote--no" : ""}`}>
      <div className="dquote__top">
        <span className="dquote__icon" aria-hidden>{no ? "✕" : "🚚"}</span>
        <div>
          <p className="dquote__title">
            {no
              ? `Sorry, we can't deliver${quote.city ? ` to ${quote.city}` : " there"} yet`
              : `Delivers${quote.city ? ` to ${quote.city}` : ""} ✓`}
          </p>
          {!no && (quote.rate || quote.date) && (
            <p className="dquote__meta">
              {quote.rate ? `Delivery ${quote.rate}` : ""}
              {quote.rate && quote.date ? " · " : ""}
              {quote.date ? `on ${quote.date}` : ""}
            </p>
          )}
        </div>
      </div>
      {quote.perishable && <p className="dquote__warn">⚠️ {quote.perishable}</p>}
    </div>
  );
}
