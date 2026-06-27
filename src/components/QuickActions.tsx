// Quick-action pills above the composer. The first few fire instant searches;
// "Check delivery" opens the browse/delivery panel (drawer on mobile).

interface Props {
  onSend: (msg: string) => void;
  onOpenPanel: () => void;
  disabled: boolean;
}

const QUICKS: { label: string; query: string }[] = [
  { label: "💐 Flowers", query: "Show me your flower arrangements" },
  { label: "🎂 Cakes", query: "Show me your cakes" },
  { label: "🎁 Hampers", query: "Show me gift hampers" },
];

export function QuickActions({ onSend, onOpenPanel, disabled }: Props) {
  return (
    <div className="quick">
      {QUICKS.map((q) => (
        <button
          key={q.label}
          className="quick__pill"
          disabled={disabled}
          onClick={() => onSend(q.query)}
        >
          {q.label}
        </button>
      ))}
      <button className="quick__pill quick__pill--alt" onClick={onOpenPanel}>
        🚚 Check delivery
      </button>
    </div>
  );
}
