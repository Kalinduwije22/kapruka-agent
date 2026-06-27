import type { ChatMessage, Product } from "../lib/types";
import { ProductCarousel } from "./ProductCarousel";
import { OrderCard } from "./OrderCard";
import { DeliveryCard } from "./DeliveryCard";
import { TrackingCard } from "./TrackingCard";

interface Props {
  message: ChatMessage;
  onChoose: (p: Product) => void;
  onZoom: (images: string[], index: number) => void;
  onTrack: (orderNumber: string) => void;
}

export function MessageBubble({ message, onChoose, onZoom, onTrack }: Props) {
  const isUser = message.role === "user";
  return (
    <div className={`turn ${isUser ? "turn--user" : "turn--sera"}`}>
      {!isUser && <span className="turn__avatar" aria-hidden>❀</span>}
      <div className="turn__stack">
        {message.text && (
          <div className={`bubble ${isUser ? "bubble--user" : "bubble--sera"}`}>
            {renderText(message.text)}
          </div>
        )}
        {message.delivery && <DeliveryCard quote={message.delivery} />}
        {message.tracking && <TrackingCard info={message.tracking} />}
        {message.products && message.products.length > 0 && (
          <ProductCarousel products={message.products} onChoose={onChoose} onZoom={onZoom} />
        )}
        {message.order && <OrderCard order={message.order} onTrack={onTrack} />}
      </div>
    </div>
  );
}

function renderText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => (
    <span key={i}>{line}{i < lines.length - 1 && <br />}</span>
  ));
}
