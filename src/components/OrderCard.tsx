import type { OrderInfo } from "../lib/types";

interface Props {
  order: OrderInfo;
  onTrack: (orderNumber: string) => void;
}

export function OrderCard({ order, onTrack }: Props) {
  return (
    <div className="order">
      <div className="order__head">
        <span className="order__spark" aria-hidden>✦</span>
        <div>
          <p className="order__title">Your order is ready</p>
          {order.orderNumber && (
            <p className="order__meta">Order #{order.orderNumber}{order.total ? ` · ${order.total}` : ""}</p>
          )}
        </div>
      </div>
      <div className="order__actions">
        {order.payUrl && (
          <a className="order__pay" href={order.payUrl} target="_blank" rel="noreferrer">Pay now ↗</a>
        )}
        {order.orderNumber && (
          <button className="order__track" onClick={() => onTrack(order.orderNumber!)}>Track order</button>
        )}
      </div>
    </div>
  );
}
