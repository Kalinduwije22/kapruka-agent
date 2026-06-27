import { useEffect, useRef, useState } from "react";
import { useChat } from "./hooks/useChat";
import { Welcome } from "./components/Welcome";
import { MessageBubble } from "./components/MessageBubble";
import { TypingIndicator } from "./components/TypingIndicator";
import { Composer } from "./components/Composer";
import { CategoryPanel } from "./components/CategoryPanel";
import { DeliveryPanel } from "./components/DeliveryPanel";
import { TrackPanel } from "./components/TrackPanel";
import { QuickActions } from "./components/QuickActions";
import { Lightbox } from "./components/Lightbox";
import type { Product } from "./lib/types";

export default function App() {
  const { messages, isThinking, error, send, stop, reset } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [zoom, setZoom] = useState<{ images: string[]; index: number } | null>(null);
  const started = messages.length > 0;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isThinking]);

  const chooseProduct = (p: Product) =>
    send(`I'd like to gift "${p.name}" (${p.price}). Can you help me with delivery and a gift message?`);
  const openZoom = (images: string[], index: number) => setZoom({ images, index });
  const trackOrder = (orderNumber: string) => send(`Please track order number ${orderNumber}.`);
  const sendAndClose = (msg: string) => { setDrawerOpen(false); send(msg); };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__left">
          <button className="hamburger" aria-label="Browse, delivery & tracking" onClick={() => setDrawerOpen((v) => !v)}>☰</button>
          <div className="brand" onClick={reset} role="button" tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && reset()} title="New chat">
            <span className="brand__mark" aria-hidden>❀</span>
            <span className="brand__name">Sera</span>
            <span className="brand__by">on Kapruka</span>
          </div>
        </div>
        <div className="topbar__tag">English · සිංහල · Singlish</div>
      </header>

      <div className="layout">
        <aside className={`sidebar ${drawerOpen ? "sidebar--open" : ""}`} aria-label="Browse, delivery and tracking">
          <CategoryPanel onPick={sendAndClose} />
          <DeliveryPanel onCheck={sendAndClose} />
          <TrackPanel onTrack={sendAndClose} />
        </aside>
        {drawerOpen && <div className="scrim" onClick={() => setDrawerOpen(false)} />}

        <div className="column">
          <main className="chat" ref={scrollRef}>
            <div className="chat__inner" aria-live="polite" aria-busy={isThinking}>
              {!started ? (
                <Welcome onPick={send} />
              ) : (
                <>
                  {messages.map((m) => (
                    <MessageBubble key={m.id} message={m} onChoose={chooseProduct} onZoom={openZoom} onTrack={trackOrder} />
                  ))}
                  {isThinking && <TypingIndicator />}
                  {error && <div className="error" role="alert">⚠ {error}</div>}
                </>
              )}
            </div>
          </main>

          <footer className="footer">
            <div className="footer__inner">
              {isThinking && (
                <div className="stoprow">
                  <button className="stop" onClick={stop}>■ Stop</button>
                </div>
              )}
              <QuickActions onSend={send} onOpenPanel={() => setDrawerOpen(true)} disabled={isThinking} />
              <Composer onSend={send} disabled={isThinking} />
              <p className="footer__note">Sera shops the live Kapruka catalog. Confirm details before you pay.</p>
            </div>
          </footer>
        </div>
      </div>

      {zoom && <Lightbox images={zoom.images} startIndex={zoom.index} onClose={() => setZoom(null)} />}
    </div>
  );
}
