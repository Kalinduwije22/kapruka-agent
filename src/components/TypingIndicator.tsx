import { useEffect, useState } from "react";

// Warm, rotating "thinking" lines so waiting feels human, not mechanical.
const LINES = [
  "Finding something special…",
  "Looking through the catalogue…",
  "Picking a few lovely options…",
  "Checking what's in stock…",
];

export function TypingIndicator() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => (v + 1) % LINES.length), 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="turn turn--sera">
      <span className="turn__avatar" aria-hidden>❀</span>
      <div className="bubble bubble--sera think">
        <span className="think__dots" aria-hidden>
          <span className="dot" /><span className="dot" /><span className="dot" />
        </span>
        <span className="think__line">{LINES[n]}</span>
      </div>
    </div>
  );
}
