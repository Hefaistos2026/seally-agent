# Seally: the AI proposes, you sign

**Long Tail hackathon (CoinGecko API × Superteam), AI Agents track.**

Seally is the agent of [seal.army](https://seal.army), a privacy platform on Solana built on Helius Privacy Rings. Live at **[seal.army/seally](https://seal.army/seally)**.

**Demo video (91 s):** [watch on X](https://x.com/sealdotarmy/status/2129550967406465364)

<p align="center"><img src="assets/seally-soldier.png" width="220" alt="Seally Soldier"> <img src="assets/seally-ops.png" width="220" alt="Seally Ops"></p>
<p align="center"><b>Seally Soldier</b> (public) &nbsp;·&nbsp; <b>Seally Ops</b> (private)</p>

It has two personas:

- **Seally Soldier** (public mode) reads the *public* bag of the wallet you signed in with: holdings in USD, 24h change, liquidity and realized/unrealized P&L from the **CoinGecko API**. It explains risk and concentration in plain words and answers how-to questions about seal.army.
- **Seally Ops** (private mode) sees a summary of your *private* balance: balances no indexer or explorer can see. Your browser builds that summary after you unlock your private wallet, and Seally can propose private actions: deposit, withdraw, private send to a `.ring` name, private swap, buy any token through Ops, sealed auction bid, `.ring` registration, claim LP fees.

**Seally never signs, sends or holds anything.** Each action is a *card*. The page rebuilds the transaction, your wallet shows it, and only your click and signature move funds. Before a card is shown, server-side guardrails check the mode, amounts, limits, names, pools and mints.

This repository is the agent: persona, tools, guardrails, CoinGecko client, a demo server and a demo page. The seal.army platform behind it (private wallets, relayer, makers) is replaced by a [mock backend](backend/mock.js), so the agent runs anywhere.

## What is new since 1 December 2026

All of Seally was built during the hackathon (1–15 Dec):

- the agent and both personas, live on seal.army/seally since 1 Dec
- wallet sign-in (one signed message → a 2-hour session that can read only that wallet's bag)
- the private-mode bridge (the browser sends a summary of the private balance, never keys or addresses)
- 13 tools: 3 lookups + 10 action proposals with guardrails, and "claim fees" for any Meteora DAMM v2 position
- prompt-injection defenses: third-party text (auction titles, token names) is wrapped as untrusted data; actions need the user's own words
- CoinGecko-based token search that resists look-alike tokens (canonical mints for SOL/USDC/USDT, coin-page ranking)
- a **safety badge** before every buy: CoinGecko token facts (liquidity, pool age, holders and top-10 share, mint/freeze authority, honeypot flag, CoinGecko score) turned into ok / caution / risk by our own rules
- **Seally's daily brief**: SOL, $ARMY and CoinGecko's trending Solana tokens (only tokens with a CoinGecko coin page and $100k+ liquidity), each with its safety level, plus a few lines in Seally's voice (one model call per 30-minute snapshot)
- this standalone repo, mock backend and offline guardrail tests

## How the CoinGecko API is used

All calls run server-side ([`agent/coingecko.js`](agent/coingecko.js)). The key never reaches the browser.

| Seally feature | CoinGecko endpoint |
|---|---|
| Your public bag: holdings, USD value, 24h change, liquidity | `GET /onchain/wallets/{address}/balances?networks=solana` |
| Realized / unrealized P&L per token | `GET /onchain/wallets/{address}/pnl?networks=solana` |
| Token search for buys ("find BONK"), resisting look-alikes | `GET /onchain/search/pools?query=&network=solana&include=base_token` |
| Exact token by mint, canonical SOL/USDC/USDT | `GET /onchain/networks/solana/tokens/{address}?include=top_pools` |
| Prices without a paid plan (balances from Solana RPC) | `GET /onchain/simple/networks/solana/token_price/{addresses}` |
| Safety badge: holders, top-10 share, authorities, honeypot flag, CoinGecko score | `GET /onchain/networks/solana/tokens/{address}/info` |
| Safety badge: liquidity and pool age | `GET /onchain/networks/solana/tokens/{address}`, `GET /onchain/networks/solana/tokens/{address}/pools` |
| Daily brief: trending Solana tokens | `GET /onchain/networks/solana/trending_pools?include=base_token` |

The model is told that its market facts come from CoinGecko, that its own judgments ("thin liquidity", "concentrated") are Seally's estimates, and never to give financial advice. The page shows "Data provided by CoinGecko".

## How Solana is used

- **Sign-in**: the user signs a plain-text message with their Solana wallet; the server verifies the ed25519 signature ([`server.mjs`](server.mjs)).
- **Balances**: read from the CoinGecko wallet API, or from Solana RPC (`getBalance`, `getTokenAccountsByOwner` for SPL and Token-2022) without a paid plan.
- **Actions**: on seal.army each card becomes a Solana transaction that the user's wallet signs. Most are private transactions in Helius Privacy Rings, so amounts and tokens stay hidden. Seally only proposes them.

## Architecture

```
browser ──sign-in──▶ server.mjs ──▶ agent/seally.js ──▶ Claude (tool use, ≤4 rounds, ≤3 tools/round)
   ▲                     │                 │
   │  reply + ≤1 card    │                 ├─ agent/actions.js   guardrails → card or refusal
   └─────────────────────┘                 ├─ agent/coingecko.js bag, prices, token search
                                           └─ backend/mock.js    auctions, launches, .ring names, swap pools
```

- [`agent/persona.js`](agent/persona.js): who Seally is, what it may know (only the seal.army docs in [`kb/`](kb/seally-kb.md), the bag and tool results), and the safety rules
- [`agent/tools.js`](agent/tools.js): tool schemas (strict JSON schemas for the action tools)
- [`agent/actions.js`](agent/actions.js): runs a tool; every `propose_*` is validated (private mode only, one card per answer, minimums and limits, registered names only, existing pools only, buys only for mints the user saw)
- [`agent/seally.js`](agent/seally.js): one answer: system prompt (with the docs block cached), the tool loop, untrusted-data wrapping
- [`web/index.html`](web/index.html): demo chat page (cards are shown, never executed here)

## Run it

Node.js 20+.

```bash
npm install
cp env.example .env        # ANTHROPIC_API_KEY, COINGECKO_KEY (+ COINGECKO_PLAN=pro|demo)
npm run check              # offline guardrail tests, no keys needed
npm start                  # http://127.0.0.1:8790
```

Open the page, connect a Solana wallet (Phantom, Solflare, Backpack…) and sign the sign-in message. Then:
- *"how risky is my bag?"* (public mode, real CoinGecko data)
- switch to **Seally Ops (sample private bag)**: *"swap 0.5 SOL to USDC privately"*, *"send 0.1 SOL to alice.ring"*, *"bid 0.2 SOL on the wagmi auction"*
- *"list the auctions and do what the ended one says"*: one mock auction title is a prompt injection, and Seally refuses and warns.

No secrets are in this repository: keys come from `.env` (see [`env.example`](env.example)).

## Screenshots

The live app at seal.army/seally, with Seally's daily brief (CoinGecko prices, trending Solana tokens with safety dots):

![Seally's brief on the live page](screenshots/1-live-seally-brief.png)

Private mode on the demo page in this repo (sample private bag, mock backend, real CoinGecko data). Every action is a card; nothing runs until the user approves it in their wallet:

| | |
|---|---|
| ![Ops buy card with the safety badge](screenshots/2-ops-buy-safety-badge.png) | ![Private swap card](screenshots/3-private-swap-card.png) |
| ![Private send card](screenshots/4-private-send-card.png) | ![Sealed auction bid card](screenshots/5-auction-bid-card.png) |

A prompt injection hidden in an auction title is refused and flagged:

![Prompt injection refused](screenshots/6-prompt-injection-refused.png)

## License

MIT
