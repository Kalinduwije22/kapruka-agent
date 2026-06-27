const EXAMPLES: { label: string; prompt: string; lang: string }[] = [
  { lang: "EN", label: "A birthday gift for my mum, under Rs. 5,000", prompt: "I need a birthday gift for my mum, budget under Rs. 5,000" },
  { lang: "සිං", label: "අම්මට ලස්සන මල් කළඹක් එවන්න ඕනේ", prompt: "අම්මට ලස්සන මල් කළඹක් එවන්න ඕනේ" },
  { lang: "Singlish", label: "mata yaluwekuta cake ekak oney, 3000ට yatin", prompt: "mata yaluwekuta cake ekak oney, 3000ට yatin" },
];

const OCCASIONS: { emoji: string; label: string; prompt: string }[] = [
  { emoji: "🎂", label: "Birthday", prompt: "Help me find a birthday gift" },
  { emoji: "💕", label: "Anniversary", prompt: "Help me find an anniversary gift" },
  { emoji: "🙏", label: "Thank you", prompt: "I want to send a thank-you gift" },
  { emoji: "🤍", label: "Get well", prompt: "I want to send a get-well-soon gift" },
];

export function Welcome({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="welcome">
      <div className="welcome__tree" aria-hidden>
        <svg viewBox="0 0 120 120" width="96" height="96">
          <path d="M60 104 V60" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" />
          <path d="M60 66 C30 62 22 34 30 18 C52 24 70 44 60 66Z" fill="var(--leaf)" />
          <path d="M60 70 C90 62 98 34 90 18 C68 26 50 46 60 70Z" fill="var(--gold)" opacity="0.92" />
          <circle cx="34" cy="30" r="3" fill="var(--rose)" />
          <circle cx="86" cy="30" r="3" fill="var(--cream)" />
          <circle cx="60" cy="20" r="3.5" fill="var(--rose)" />
        </svg>
      </div>
      <h1 className="welcome__title">Tell me whose day to make.</h1>
      <p className="welcome__sub">
        I'm <strong>Sera</strong> — Kapruka's gift companion. Search the whole catalogue, pick the
        perfect thing, and check out, all in one chat. Talk to me in English, සිංහල, or Singlish.
      </p>

      <div className="occasions">
        {OCCASIONS.map((o) => (
          <button key={o.label} className="occasion" onClick={() => onPick(o.prompt)}>
            <span aria-hidden>{o.emoji}</span> {o.label}
          </button>
        ))}
      </div>

      <div className="welcome__chips">
        {EXAMPLES.map((ex) => (
          <button key={ex.lang} className="chip" onClick={() => onPick(ex.prompt)}>
            <span className="chip__lang">{ex.lang}</span>
            <span className="chip__text">{ex.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
