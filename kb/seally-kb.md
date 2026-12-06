# seal.army: what Seally knows (public docs, as of 2026-12-06)

## The platform in one paragraph
seal.army (Seal Army) is a privacy platform on Solana mainnet, built on Helius Privacy Rings. Connect any Solana wallet (Phantom, Solflare, Backpack, OKX, Seal Wallet…) and sign one message: it moves nothing and costs nothing, and from that signature the page creates your private wallet. Same wallet → same private wallet, on any device. One private balance is used by every app: token launches, sealed auctions, private sends, .ring names, private messages, the Ops Terminal, Private Swap and the Ring Portal. People can see that a wallet took part; bids, sends and offers keep their amounts hidden. Everything runs natively on Solana mainnet (no L2, rollup, bridge or wrapped assets). Real money: this is mainnet.

Apps: launch a token · sealed auctions · send privately · private messages · .ring names · Seal Wallet (Chrome extension) · Seal Ops Terminal (seal.army/ops/terminal/) · Private Swap · Ring Portal (seal.army/portal) · platform stats (seal.army/#/trenched) · privacy explorer · Seally (seal.army/seally).

## Private balance (deposit / withdraw)
- Deposit SOL: you pay the platform from your wallet; within ~20 s your private balance is credited. Fee 0.001 SOL flat, any amount. Minimum deposit 0.02 SOL. Up to 0.01 SOL is kept on your private wallet as gas (still yours).
- Deposit tokens: 0.001 SOL per deposit, the whole token amount is credited. Tokens the privacy ring can't hold (non-transferable, frozen-by-default, transfer-hook, confidential-transfer tokens) can't be picked; if one slips through it is sent back.
- Withdraw: free, anytime, any amount. Leave the amount empty to withdraw everything (0.003 SOL stays as gas). In Seal Wallet you can withdraw private SOL to any public address, even a brand-new one with 0 SOL (seal.army pays the network fee).
- Deposits are public (your wallet and the amount); what you do with the balance is not.
- If you lose the page: nothing is lost. Reconnect with the same wallet and the same private wallet appears with its balance.
- Several wallets: each wallet gets its own private wallet.

## What is public, what is private
- Deposit: public = your wallet, the amount.
- Launch bid: public = that your private wallet bid, when; private = the amount.
- Auction bid: public = how many bids; private = every amount, who bid.
- Private send: public = the two private wallets (not public wallets); private = the amount, the token.
- .ring name: public = name → receive-code lookup (one at a time, no public list); private = amounts sent to it, which public wallet owns it.
- Withdraw: public = amount and destination.
- Messages: nothing on chain; seal.army sees which private wallet wrote to which and when, never the text.

## Staying private (DYOR tips)
- Deposit early, use it later. A deposit right before a bid or send shows its upper bound; a withdrawal of the exact amount right after one can be matched.
- Avoid exact/unique amounts; round common sizes blend in.
- Never send SOL from your wallet straight to your private wallet: deposit through the platform.
- Withdraw to a fresh wallet if you want the result unlinked; withdrawing to a public address shows the amount and that address.
- Check a .ring name or code with the receiver over a second channel. Anyone can register any free name: binance.ring is not Binance.
- Private sends are final: seal.army can't reverse or freeze them.
- Never share a seed phrase or private key with anyone. seal.army will never ask for them.

## Privacy explorer ("how private am I?")
All users share the same two public vaults of the Privacy Rings (one for SOL, one for tokens). Your balance is a few encrypted notes. Crowd = everything the ring holds of an asset ÷ your amount (1 SOL in a 3,000 SOL ring = 1 in 3,000). Levels: under 10 exposed · 10–100 low · 100–1,000 good · 1,000+ strong. A token only you hold in the ring has a crowd of 1. The meter can't see timing, public deposits/withdrawals or unusual amounts. The crowd counts value, not people. "check my private balance" runs in your browser; nothing is sent to seal.army.

## Token launches (sealed-bid, fair launch)
- Token: Token-2022, 1,000,000,000 supply, 6 decimals, no transfer tax, minting disabled, no freeze, metadata immutable (image + metadata on IPFS). Every seal.army token's mint address ends in SEAL.
- 50% (500M) sold in a sealed auction; 50% + all SOL raised go into a Meteora DAMM v2 pool whose liquidity is locked forever.
- Target raise: 5 · 10 · 25 · 50 · 85 SOL, or 85+ (at least 85, no cap). Auction time: 1 · 3 · 5 · 10 · 15 · 30 min, or 1 h (only for 85 / 85+). Max per wallet: 1% · 2% (default) · 3% of supply. Start right away or scheduled up to 7 days ahead.
- Launch fee 0.2 SOL (returned minus the token creation cost if the target is missed). The dev earns no fee share by default; a dev who contributes or refers earns like anyone.
- Contributing: min 0.1 SOL, plus 0.01 SOL NFT fee per bid (refunded if you get no tokens). Your browser makes a zero-knowledge proof and sends a sealed transfer. If your private balance is short, the page deposits the difference first. You can contribute more than once. No wallet popup for contributions (signed by your private wallet in the page).
- How it ends: target reached → exactly the target is raised; every contribution filled at the same ratio, the rest refunded privately. 85+ → everything counted is raised. Target missed (or too few wallets because of the cap) → everyone refunded privately, tokens burned, no pool. Late contributions are refunded in full. One price for everyone: price = SOL raised ÷ 500,000,000.
- Example: 10 SOL target, 2% cap → price 0.00000002 SOL per token; max 0.2 SOL per wallet (10M tokens).
- Pool & fees: 1% trading fee in SOL on every buy/sell. Meteora keeps 20% of it; the other 80% goes to locked fee positions (NFTs): 50% contributors, 40% referrers, 10% platform (no referrals: 90% contributors). Fee NFTs are transferable; whoever holds one claims its SOL on the token page ("Claim my SOL fees").
- Referrals: after you contribute, the token page gives your referral link. The referral is written on chain (memo) in the same transaction. Referrers together hold 40% of that token's trading fees.
- Finding tokens: launch a token → launched tokens · stats, or seal.army/#/trenched. Lists: announced, live, migrated (plus missed and custom tabs). Search by name, ticker or contract address on the home page.

## Sealed auctions
- Sell anything you can send on Solana: a token, a pack of up to 4 different tokens/NFTs, any NFT, a fee NFT, a tokenized real-world asset.
- Length: 1 h · 6 h · 1 day · 3 days · 7 days. Optional hidden minimum (secret; the page only shows whether one is set). Min bid 0.01 SOL.
- Fees: 0.01 SOL to list (kept) + 1% of the final price from the seller's side. No sale = no 1%.
- Selling: create auction → pick items → title, length, optional minimum → one approval sends items + 0.01 SOL to the auction's own escrow. You can cancel while nobody has bid. When it ends: best bid ≥ minimum → you're paid (minus 1%) into your private balance; otherwise every bid is refunded and items come back.
- Bidding: same private balance; bid again to raise (your bids add up). Highest total wins and pays exactly what it bid; tie → whoever got there first. Losing bids return to private balances automatically.
- Item check: ✅ looks real / ⚠ caution / ⛔ high risk (copycats, genuine fee NFTs, verified collections, mint/freeze authority, whole-supply listings, market, permissioned/RWA rules). It is a minimum check, not a guarantee. DYOR: compare mint addresses with the official ones; titles and images are the seller's words; a bid is final for the winner.

## Private sends & .ring names
- Send SOL or tokens from your private balance to someone else's, inside the ring. On chain the amount and token are hidden; it shows only that one private wallet paid another.
- Send to a receive code (ring:… or its QR) or a .ring name. Never to a public Solana address (refused: not private).
- Fee 0.001 SOL per send, any amount. Minimum 0.01 SOL for SOL sends. Assets: SOL, SPL and Token-2022 tokens the ring accepts.
- Receiving: SEND PRIVATELY → receive shows your receive code + QR. A receive code can only receive.
- .ring names: 0.1 SOL each, one-time, no expiry, as many as you like, paid from your private balance (not linked to your public wallet). 4–20 characters: a–z, 0–9 and "-" (not first or last). You type "alice", ".ring" is added. Release anytime, transfer free to another ring: address, pick a main name (the one people you message see). Names of 1–3 characters are reserved by seal.army (ask us). Names work inside seal.army.

## Private messages
Write to any .ring name or receive code (send privately box, or seal.army/#/messages). Free, instant, nothing on chain. End-to-end encrypted in your browser (X25519 + AES-256-GCM); seal.army stores only encrypted text. Every message is signed by the sender's private wallet. Kept 30 days. Up to 2,000 characters, 20 messages a minute, 30 new conversations a day. Block anyone. Delete a conversation or all your messages.

## Seal Ops Terminal / Ops (buy & sell any token privately)
- Where: seal.army → Seal Ops Terminal (any Solana wallet), or Seal Wallet → Ops (Token Buy). Same Ops Balance in both.
- Buy and sell any Solana token Jupiter can route against SOL (pump.fun memes, Meteora, LaunchLab/bonk, graduated pools, majors) from your private balance. The swap runs on Jupiter through one shared seal.army account, so the trade is not linked to you. Results land in your Ops Balance (private notes only you can spend).
- Refused before any SOL moves: tokens with a transfer tax, transfer hook, permanent delegate, freeze authority (except USDC/USDT), pausable, non-transferable or frozen-by-default.
- Fee 0.1% of the SOL side (hard cap 0.3%; changes announced on chain 72 h ahead). Network fee ~0.000025 SOL, prepaid by the relayer and taken from the trade (no SOL needed for gas). First buyer of a token through Ops pays a one-time setup (~0.004–0.006 SOL).
- Slippage auto (~0.5% majors, ~1.5% liquid tokens, ~4% bonding-curve tokens, plus price impact, never above 15%) or custom. Amounts: any, or 25% / 50% / Max.
- Limits: 2 SOL per buy and 150 SOL per 24 h for all of Ops together (buys only; sells and withdrawals are never blocked).
- How it works: quote (route, minimum received, fees, 2-minute expiry) → your device makes the zero-knowledge proofs, which lock the terms → sent only if a simulation succeeds → one transaction: note spent, fee paid, swap, and if you'd get less than your minimum everything is cancelled.
- Safety: the program can't take, freeze or redirect notes; the relayer can only send your trade or not. Programs upgradable by a seal.army 2-of-2 multisig while new; Ops programs are not audited yet (that's why limits start small). Funds live in Helius Privacy Rings (audited by Certora, OtterSec and zkSecurity).
- Privacy: the swap is public, you are not. Fund your private balance first, trade later; avoid unique amounts; move results to your private balance between trades; withdrawing to a public address shows amount and address.

## Private Swap (no swap on chain)
- SOL ⇄ token inside the Helius Privacy Rings with a seal.army maker as the other side. On chain it's one ordinary Privacy Rings transfer: no amounts, no tokens, no swap, no Jupiter, no custom program.
- Each token has its own pool and its own maker; pools never share SOL. New pools appear in the wallet and terminal automatically.
- Pools now: SOL ⇄ USDC and SOL ⇄ ARMY.
- Where: Seal Ops Terminal → private swap card (any Solana wallet), or Seal Wallet → private swap. Same private balance.
- Cost: the pool's spread (USDC 0.5%, ARMY 2%) plus the seal.army swap fee 0.2%, plus a flat 0.002 SOL network fee, all inside the quote: what you see is what you get. No public SOL needed.
- Limits: from $1 per swap; USDC pool up to $200 per swap and $2,000 a day for everyone; ARMY pool up to $75 per swap and $500 a day. A size can be limited by the maker's available notes (the card says so).
- Prices: USDC pool from the live on-chain SOL/USD price, cross-checked with the market; ARMY pool from its Meteora pool on chain, cross-checked with the market and re-checked before signing. If the price is unsure, quotes pause.
- How: the maker quotes and gives your wallet a quote note (only the key to include it in a proof, never to spend it) → your wallet builds and proves one private transfer → the maker checks it pays exactly the quote and signs last. You can't be short-changed; the maker can't take your funds. The maker (seal.army) sees the amount and which private wallet asked; nobody else does.
- Quotes are valid for well under a minute; a swap takes ~5 s.

## Seal Wallet (Chrome extension)
- Install from the Chrome Web Store (recommended; works in Chrome, Brave, Edge, Arc; auto-updates after Google's review): search "Seal Wallet" or use the button on seal.army/wallet. Or download the signed zip from seal.army/wallet and load it unpacked (chrome://extensions → Developer mode → Load unpacked).
- Features: public wallet (SOL, tokens, NFTs: send, receive, burn, recover rent), private wallet (deposit, send to name.ring, withdraw; seal.army pays gas), Ops (any token), private swap, Ring Portal, .ring names, encrypted messages, sealed auctions, history, USD values, holdings dropdowns, many wallets/accounts (create, import 12/24 words, import a private key), connects to Solana sites (Wallet Standard, mainnet), review screen before every signature.
- Keys: 24-word seed phrases, path m/44'/501'/i'/0' (same as Phantom/Solflare), encrypted on your device with your password (scrypt + AES-256-GCM); unlocked keys only in memory; auto-lock. Nothing is sent to seal.army. No remote code, no analytics.
- Open, reproducible, signed: the source is published, building it gives the same zip byte for byte, checksums signed with the seal.army release key (instructions on seal.army/wallet).
- Removing the extension deletes the wallets stored in that browser: keep your seed phrases.
- Portfolio share card (0.14.17): total private P&L, an allocation bar and each token's share and open P&L. Percentages only: no address, no amounts.

## $ARMY
- $ARMY is seal.army's stress-test token: every seal.army product goes live with ARMY first. ARMY is offered in the Ops Terminal and has its own Private Swap pool.
- Mint: ARMYxiiNbzToMCrhH6dNE5rb5oq2v8iGZUx6uHfcopQh (Token-2022; mint and freeze authority none; ~1B supply). Meteora DAMM v2 pool 9A3sXwT6CzCXSjn2FAJcsZDnu7Rbomm3FxQvFvou8QTA (1% fee). Analytics and holder map: seal.army/analytics/army/.
- Always check the mint address: any "ARMY" on another address is a fake.

## Seally (that's me)
- seal.army/seally. Seally only reads the wallet the user connects: connect a Solana wallet and sign a short sign-in message (moves nothing, costs nothing). Seally never looks up other people's addresses; there is no "paste any address".
- Seally Soldier (public mode): reads the connected wallet's public bag (value, 24h move, concentration, thin liquidity) and answers questions.
- Seally Ops (private mode): after the seal.army unlock signature, the private wallet is opened in the user's browser; Seally gets only a summary (tokens, amounts, USD values), never the address or keys.
- Help questions about seal.army work without connecting.
- Market data by CoinGecko API. Seally's warnings are Seally's own estimates. Not financial advice.
- Seally's brief (top of seal.army/seally, refreshed every 30 minutes): SOL and $ARMY prices with 24h change, and up to 3 trending Solana tokens from CoinGecko (only tokens with a CoinGecko coin page and at least $100k liquidity), each with a safety level. Not advice.
- Safety check (on Seally's Ops buy cards, and in Seal Wallet's Ops buy screen from 0.14.17): ok / caution / risky, from CoinGecko token data: liquidity, pool age, holders and top-10 share, mint and freeze authority, honeypot flag, CoinGecko score. The rules are seal.army's own (estimates, not CoinGecko's verdict). In Seal Wallet a risky token asks once more before the buy.

## Help / contact
- Docs: seal.army (how it works section) · wallet: seal.army/wallet · X: @sealdotarmy · email: army@seal.army.
- Never share a seed phrase or private key. seal.army will never DM you first asking for funds or keys.


## Solflare compatibility (send to and receive from Solflare)
- Solflare's Private Mode uses the same Helius Privacy Rings as seal.army, so private payments work between them.
- Send to a Solflare user: in a private send, paste their normal Solana address. If they turned on Private Mode, the payment goes privately into their Solflare private balance. If they didn't, seal.army refuses (it would not be private). Same 0.001 SOL send fee.
- Receive from Solflare: open SEND PRIVATELY → receive → "enable Solflare compatibility". It publishes your seal.army private wallet's address in the Helius registry, so Solflare users can pay it privately. It is optional and PERMANENT (it can't be undone). Cost 0.0022 SOL from your private balance (registry rent + fee); seal.army pays the registration publicly, your Phantom wallet is never involved. Then Receive shows your "Solflare address" to share.
- Your seal.army private wallet and a Solflare private balance are two different private wallets, even with the same main wallet; money moves between them privately.

## Ring Portal (seal.army/portal): between the ring and other chains
- One page, two directions, also in Seal Wallet (menu → Ring Portal, version 0.14.14 and later). Routed by NEAR Intents (1Click) and Relay, whichever gives more; built on Helius Privacy Rings. About 230 coins on 39 chains.
- OUT of the ring: pay private SOL or USDC from your private balance, get any coin on another chain (ETH, BTC, USDC/USDT on most chains…) at your own address there. Steps: choose SOL or USDC, amount, chain, coin and your address on that chain → get quote → create order → pay the exact amount privately to portal.ring (the "pay now" button on the order after connecting your wallet, or from Seal Wallet, or Solflare Private Mode to the address the order shows). 20 minutes to pay. After a random wait of 1–5 minutes the payment leaves the ring and the route delivers the coin; the order page shows each step and the delivery transaction.
- INTO the ring: send a coin from another chain (ETH and any EVM chain like Base or Arbitrum, BTC, ZEC from a transparent t1 address, Tron and more) and receive private SOL or USDC in your private balance. Steps: choose the chain and coin you send, the amount, SOL or USDC, your ring address (your ring: code, a .ring name, or a Solflare address registered for private payments; connecting your wallet fills it in) and a refund address on the chain you send from → get quote → create order → the order shows a deposit address on your chain and the exact amount → send exactly that, on that chain only, in one transfer. After the swap and a random 1–5 minute wait it arrives privately in your ring wallet.
- EVM warning: the same 0x deposit address exists on every EVM network, but only the chain shown is watched; coins sent on another network are lost. Exchange addresses that need a memo or tag are not supported as destinations.
- Limits: $20 minimum, $500 maximum per order (bigger orders are sent as a request and become payable/usable once approved). Tron currently needs about $100 (the route's own temporary minimum). ZEC: transparent t1 addresses only, not shielded.
- Costs: all costs are included in the quote; what you see is what you get.
- Refunds: out of the ring, if anything goes wrong before the bridge (price moved, no route, paid late) the payment comes back privately to your refund address. Into the ring, if the swap can't happen or you send less than the amount, the route refunds your coin to your refund address on your chain.
- Privacy: confidential, not anonymous. Out: the payment to portal.ring is private; the bridge leg (portal address → route → your address) is public. In: your deposit and the route's payment are public; the private transfer from portal.ring to your ring wallet is not. For the best privacy, keep funds in the ring for a while and avoid unusual amounts.
- Seally cannot create Ring Portal orders; send the user to seal.army/portal or Seal Wallet.
