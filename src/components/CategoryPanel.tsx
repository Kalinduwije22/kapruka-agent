// Browse-the-catalogue panel. Each tile sends a natural search to Sera, who
// runs the real kapruka_search_products / kapruka_list_categories tools.
// These cover Kapruka's main gifting categories. Swap/extend freely — or wire
// to live categories later by having Sera call kapruka_list_categories.

const CATEGORIES: { emoji: string; label: string; query: string }[] = [
  { emoji: "💐", label: "Flowers", query: "Show me your flower arrangements" },
  { emoji: "🎂", label: "Cakes", query: "Show me your cakes" },
  { emoji: "🎁", label: "Hampers", query: "Show me gift hampers" },
  { emoji: "🍫", label: "Chocolates", query: "Show me chocolates" },
  { emoji: "🧸", label: "Toys & Kids", query: "Show me toys and gifts for kids" },
  { emoji: "📱", label: "Electronics", query: "Show me electronics" },
  { emoji: "⌚", label: "Watches", query: "Show me watches" },
  { emoji: "🛒", label: "Groceries", query: "Show me grocery items" },
  { emoji: "💍", label: "Jewellery", query: "Show me jewellery" },
];

export function CategoryPanel({ onPick }: { onPick: (query: string) => void }) {
  return (
    <section className="panel">
      <h2 className="panel__title">Browse the catalogue</h2>
      <div className="cats">
        {CATEGORIES.map((c) => (
          <button key={c.label} className="cat" onClick={() => onPick(c.query)}>
            <span className="cat__emoji" aria-hidden>{c.emoji}</span>
            <span className="cat__label">{c.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
