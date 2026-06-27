import { useState } from "react";
import type { Product } from "../lib/types";

interface Props {
  product: Product;
  onChoose: (p: Product) => void;
  onZoom: (images: string[], index: number) => void;
}

export function ProductCard({ product, onChoose, onZoom }: Props) {
  const gallery = product.images && product.images.length ? product.images : product.image ? [product.image] : [];
  const [active, setActive] = useState(0);
  const current = gallery[active];

  return (
    <article className="card">
      <div className="card__media">
        {current ? (
          <button className="card__zoom" onClick={() => onZoom(gallery, active)} aria-label="View larger">
            <img src={current} alt={product.name} loading="lazy" />
            <span className="card__zoomicon" aria-hidden>⤢</span>
          </button>
        ) : (
          <div className="card__media--empty" aria-hidden>🎁</div>
        )}
        {product.note && <span className="card__chip">{product.note}</span>}
      </div>

      {gallery.length > 1 && (
        <div className="thumbs">
          {gallery.slice(0, 4).map((src, i) => (
            <button
              key={i}
              className={`thumb ${i === active ? "thumb--on" : ""}`}
              onClick={() => setActive(i)}
              aria-label={`Image ${i + 1}`}
            >
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <div className="card__body">
        <h3 className="card__name" title={product.name}>{product.name}</h3>
        <div className="card__row">
          <span className="card__price">{product.price}</span>
          <button className="card__btn" onClick={() => onChoose(product)}>Gift this 🎁</button>
        </div>
        {product.url && (
          <a className="card__link" href={product.url} target="_blank" rel="noreferrer">
            View on Kapruka ↗
          </a>
        )}
      </div>
    </article>
  );
}
