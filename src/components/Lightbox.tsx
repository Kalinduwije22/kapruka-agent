import { useEffect, useState } from "react";

interface Props {
  images: string[];
  startIndex: number;
  onClose: () => void;
}

export function Lightbox({ images, startIndex, onClose }: Props) {
  const [i, setI] = useState(startIndex);
  const prev = () => setI((v) => (v - 1 + images.length) % images.length);
  const next = () => setI((v) => (v + 1) % images.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="lightbox" onClick={onClose}>
      <button className="lightbox__close" aria-label="Close" onClick={onClose}>✕</button>
      {images.length > 1 && (
        <button className="lightbox__nav lightbox__nav--prev" aria-label="Previous"
          onClick={(e) => { e.stopPropagation(); prev(); }}>‹</button>
      )}
      <img className="lightbox__img" src={images[i]} alt="" onClick={(e) => e.stopPropagation()} />
      {images.length > 1 && (
        <button className="lightbox__nav lightbox__nav--next" aria-label="Next"
          onClick={(e) => { e.stopPropagation(); next(); }}>›</button>
      )}
      {images.length > 1 && <span className="lightbox__count">{i + 1} / {images.length}</span>}
    </div>
  );
}
