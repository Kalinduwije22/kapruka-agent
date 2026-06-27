# Sera — Kapruka Agent Challenge 2026

A trilingual (English / සිංහල / Singlish) AI shopping companion built on the live
**Kapruka MCP**. Sera searches the real catalog, shows products as visual cards,
and takes a customer all the way to a click‑to‑pay checkout — in whichever
language they type.

> **Concept:** *Kapruka* (කප්රුක) is the wish‑fulfilling tree of Sinhala lore.
> Sera grants gift‑wishes. The whole UI is built around that idea.

---

## How it works

```
Browser (React chat UI)
   │  POST /api/chat   { system, messages[] }
   ▼
api/chat.ts  (Vercel Edge Function)
   │  Anthropic Messages API
   │    + mcp_servers: [ https://mcp.kapruka.com/mcp ]
   │    + tools: [ mcp_toolset → kapruka ]
   ▼
Claude runs the Kapruka tools server‑side and returns content blocks
   │
   ▼
src/lib/parseResponse.ts  →  text bubbles + product cards + pay link
```

The Anthropic **MCP connector** runs the tool‑calling loop for you, so there's no
MCP client to maintain. Your API key stays server‑side in `api/chat.ts`.

---

## Run locally

```bash
npm install
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env        # your key
npx vercel dev                                     # serves UI + /api/chat together
```

`npx vercel dev` is the easiest way to run the React app and the Edge Function
together. (`npm run dev` alone serves only the UI — the `/api/chat` call needs the
Vercel runtime, or your own small proxy.)

## Deploy (keep it live — the rules require a working public URL)

```bash
npm i -g vercel
vercel            # first deploy
vercel --prod     # production URL
```

Then in the Vercel dashboard → **Project → Settings → Environment Variables**, add
`ANTHROPIC_API_KEY`. Redeploy. Deploy early and keep it up so a late breakage
can't sink your entry.

---

## ⚠️ Two things to confirm against the real MCP

Everything builds and runs, but two spots depend on details the MCP docs don't
publish. Connect with the MCP Inspector first (`npx @modelcontextprotocol/inspector`,
Streamable HTTP, `https://mcp.kapruka.com/mcp`), call the tools by hand, and look at
the real JSON. Then:

1. **Product fields** — `src/lib/parseResponse.ts` → `normalizeOneProduct()` and
   `pickImage()`. The parser already tries the common field names
   (`name`/`title`, `price`/`selling_price`, `image`/`image_url`/`images[0]`…). If
   Kapruka uses different keys, add them to the lists. **Images drive your 20
   visual‑richness points — make sure the image field maps.**

2. **Order / pay link** — same file, `normalizeOrder()`. Confirm the key that holds
   the pay URL (`pay_url`, `payment_url`, `checkout_url`…) matches what
   `kapruka_create_order` actually returns.

3. **API beta header** — `api/chat.ts` uses `anthropic-beta: mcp-client-2025-11-20`
   (current as of writing). If a call fails with a beta/version error, check
   docs.claude.com/en/docs/agents-and-tools/mcp-connector for the latest string.

---

## Where to spend your remaining effort (the rubric)

- **Experience & polish (30)** + **Visual richness (20)** = half the score. The
  product cards and the welcome screen are your showpieces — keep them flawless.
- **Personality (15)** lives entirely in `src/lib/systemPrompt.ts`. Read Sera's
  voice aloud; make it someone people enjoy.
- **Bonus** — the trilingual handling (especially **Sinhala/Singlish**) is your
  differentiation. The welcome chips seed an English, a Sinhala and a Singlish
  example so a judge sees it in the first 10 seconds without typing Sinhala
  themselves. Also wired for: gift messages, delivery‑date checks, multi‑item
  carts (Sera tracks the cart in conversation).

---

## File map

```
api/chat.ts                 Edge function → Anthropic API + Kapruka MCP
src/lib/systemPrompt.ts     Sera's personality + the language rules  ← tune the voice
src/lib/parseResponse.ts    Blocks → cards + pay link                ← adjust field names
src/lib/types.ts            Shared types
src/hooks/useChat.ts        Message state + send loop
src/components/              Welcome, MessageBubble, ProductCard/Carousel, OrderCard,
                            Composer, TypingIndicator
src/styles.css              The whole visual identity
```

## Model

Defaults to `claude-sonnet-4-6` (fast + cheap enough for an interactive demo). For
a richer personality you can switch to an Opus model in `api/chat.ts` — slower and
pricier, so weigh it for a live demo.
