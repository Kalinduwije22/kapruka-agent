import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiMessage, ChatMessage, ParsedTurn } from "../lib/types";
import { parseTurn } from "../lib/parseResponse";
import { parseTurnGroq } from "../lib/parseResponseGroq";
import { SYSTEM_PROMPT } from "../lib/systemPrompt";
import { PROVIDER } from "../lib/provider";

let idCounter = 0;
const nextId = () => `m${++idCounter}_${Date.now()}`;

const ENDPOINT = PROVIDER === "groq" ? "/api/chat-groq" : "/api/chat";

// Persistence + context-window bounds.
const STORE_KEY = "sera_chat_v1";
const MAX_STORED_MESSAGES = 60; // UI history kept across refreshes
const MAX_API_HISTORY = 24;     // turns replayed to the model (bounds token cost)

interface Persisted { messages: ChatMessage[]; history: ApiMessage[]; }

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Persisted;
      if (Array.isArray(p.messages) && Array.isArray(p.history)) return p;
    }
  } catch { /* ignore corrupt storage */ }
  return { messages: [], history: [] };
}

// A short, structured summary of an assistant turn so multi-turn carts have
// context even when the visible text was empty (cards only).
function summarize(parsed: ParsedTurn): string {
  if (parsed.text) return parsed.text;
  const bits: string[] = [];
  if (parsed.products.length) {
    bits.push("Showed: " + parsed.products.slice(0, 6).map((p) => `${p.name} (${p.price})`).join("; "));
  }
  if (parsed.delivery) {
    bits.push(parsed.delivery.deliverable === false
      ? `Delivery not available${parsed.delivery.city ? ` to ${parsed.delivery.city}` : ""}.`
      : `Delivery available${parsed.delivery.city ? ` to ${parsed.delivery.city}` : ""}${parsed.delivery.rate ? `, ${parsed.delivery.rate}` : ""}.`);
  }
  if (parsed.order?.orderNumber) bits.push(`Order #${parsed.order.orderNumber} created.`);
  if (parsed.tracking?.status) bits.push(`Order status: ${parsed.tracking.status}.`);
  return bits.join(" ") || "(no content)";
}

export function useChat() {
  const initial = useRef<Persisted>(load());
  const [messages, setMessages] = useState<ChatMessage[]>(initial.current.messages);
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const history = useRef<ApiMessage[]>(initial.current.history);
  const abortRef = useRef<AbortController | null>(null);

  // Persist on change (trim to the most recent messages).
  useEffect(() => {
    try {
      const trimmed = messages.slice(-MAX_STORED_MESSAGES);
      localStorage.setItem(STORE_KEY, JSON.stringify({ messages: trimmed, history: history.current }));
    } catch { /* storage full or unavailable — non-fatal */ }
  }, [messages]);

  const send = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;

    setError(null);
    const userMsg: ChatMessage = { id: nextId(), role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    history.current.push({ role: "user", content: trimmed });
    if (history.current.length > MAX_API_HISTORY) {
      history.current = history.current.slice(-MAX_API_HISTORY);
    }
    setIsThinking(true);

    // Cancel any in-flight request before starting a new one.
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ system: SYSTEM_PROMPT, messages: history.current }),
        signal: ctrl.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Something went wrong.");

      const parsed: ParsedTurn = PROVIDER === "groq" ? parseTurnGroq(data) : parseTurn(data.content ?? []);
      const { text: replyText, products, order, delivery, tracking } = parsed;

      const reply: ChatMessage = {
        id: nextId(),
        role: "assistant",
        text: replyText || (products.length || delivery || order || tracking ? "" : "…"),
        products: products.length ? products : undefined,
        order,
        delivery,     // ← carried through (was dropped before)
        tracking,     // ← carried through (was dropped before)
      };
      setMessages((prev) => [...prev, reply]);
      history.current.push({ role: "assistant", content: summarize(parsed) });
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // cancelled — not an error
      setError((e as Error).message);
    } finally {
      if (abortRef.current === ctrl) abortRef.current = null;
      setIsThinking(false);
    }
  }, [isThinking]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setIsThinking(false);
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    history.current = [];
    setError(null);
    try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
  }, []);

  return { messages, isThinking, error, send, stop, reset };
}
