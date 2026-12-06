// Offline checks of the action guardrails (no API keys needed): every propose_* call is validated before it can become a card.
//   node scripts/check.mjs
import { runTool } from "../agent/actions.js";
import { backend } from "../backend/mock.js";

const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const pub = { mode: "public", wallet: "11111111111111111111111111111111", bag: { holdings: [] }, backend };
const priv = { ...pub, mode: "private", bag: { holdings: [{ mint: USDC, symbol: "USDC", where: "private", amount: 50 }] } };
const st = () => ({ actions: [], okMints: new Set([USDC]) });
let pass = 0, fail = 0;
async function expect(what, ctx, name, input, card) {
  const s = st(), out = await runTool(name, input, ctx, s), ok = card ? s.actions.length === 1 : s.actions.length === 0;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : `  → ${out}`}`); ok ? pass++ : fail++;
}
await expect("public mode cannot propose a deposit", pub, "propose_deposit", { amount_sol: 1 }, false);
await expect("private mode can propose a deposit", priv, "propose_deposit", { amount_sol: 1 }, true);
await expect("deposit below the 0.02 SOL minimum is refused", priv, "propose_deposit", { amount_sol: 0.001 }, false);
await expect("send to an unregistered .ring name is refused", priv, "propose_private_send", { to: "nobody-here", asset: "SOL", amount: 0.1 }, false);
await expect("send to a registered .ring name works", priv, "propose_private_send", { to: "alice.ring", asset: "SOL", amount: 0.1 }, true);
await expect("send to a public address without private mode is refused", priv, "propose_private_send", { to: "So11111111111111111111111111111111111111112", asset: "SOL", amount: 0.1 }, false);
await expect("SOL send below 0.01 is refused", priv, "propose_private_send", { to: "alice", asset: "SOL", amount: 0.001 }, false);
await expect("swap on a pool that doesn't exist is refused", priv, "propose_private_swap", { token: "BONK", side: "buy", amount: 1 }, false);
await expect("swap on the USDC pool works", priv, "propose_private_swap", { token: "USDC", side: "buy", amount: 0.5 }, true);
await expect("Ops buy of a mint the user never saw is refused", priv, "propose_ops_buy", { mint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", symbol: "X", amount_sol: 0.1 }, false);
await expect("Ops buy above the 2 SOL limit is refused", priv, "propose_ops_buy", { mint: USDC, symbol: "USDC", amount_sol: 5 }, false);
await expect("bid on an ended auction is refused", priv, "propose_auction_bid", { auction_id: "demo3auc", amount_sol: 1 }, false);
await expect("bid on an invented auction id is refused", priv, "propose_auction_bid", { auction_id: "nope", amount_sol: 1 }, false);
await expect("bid on a live auction works", priv, "propose_auction_bid", { auction_id: "demo1auc", amount_sol: 0.5 }, true);
await expect("registering a taken .ring name is refused", priv, "propose_ring_register", { name: "alice" }, false);
await expect("registering a 3-character name is refused", priv, "propose_ring_register", { name: "abc" }, false);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
