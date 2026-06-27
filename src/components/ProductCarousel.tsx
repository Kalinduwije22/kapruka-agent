import type { Product } from "../lib/types";
import { ProductCard } from "./ProductCard";

interface Props {
  products: Product[];
  onChoose: (p: Product) => void;
  onZoom: (images: string[], index: number) => void;
}

export function ProductCarousel({ products, onChoose, onZoom }: Props) {
  return (
    <div className="carousel" role="list">
      {products.map((p) => (
        <div role="listitem" key={p.id}>
          <ProductCard product={p} onChoose={onChoose} onZoom={onZoom} />
        </div>
      ))}
    </div>
  );
}
