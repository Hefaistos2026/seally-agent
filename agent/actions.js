// Runs one tool call. Lookups return data; propose_* calls are checked here (mode, limits, names, pools, mints) and,
// if they pass, become an action card. A refused call returns the reason to the model, which tells the user.
import { findToken, safetyOf } from "./coingecko.js";

const isMint = m => typeof m === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m);

// ctx: { mode: "public" | "private", wallet: address | null, bag, backend }
// state: { actions: [], okMints: Set }  (okMints = mints the model may propose for a buy: from find_token or the bag)
export async function runTool(name, input, ctx, state) {
  const { backend } = ctx, A = state.actions;
  if (name === "list_auctions") return JSON.stringify(await backend.auctions());
  if (name === "list_launches") return JSON.stringify(await backend.launches());
  if (name === "find_token") { const v = await findToken(input?.query); for (const t of v) state.okMints.add(t.mint); return JSON.stringify(v) }
  if (name === "propose_claim_fees") {
    if (!ctx.wallet) return "Refused: the user must connect a wallet first.";
    if (A.length) return "Only one action card per answer.";
    A.push({ kind: "claim_fees" }); return "Card shown: it lists the fee positions of the connected wallet and what each can claim. Nothing happens unless the user presses the button and approves in their wallet.";
  }
  if (ctx.mode !== "private") return "Not available in public mode: the user must switch to Seally Ops (private mode) so their private wallet is open in the browser.";
  if (A.length) return "Only one action card per answer. Ask the user to confirm this one first.";
  const sol = Number(input?.amount_sol);
  switch (name) {
    case "propose_deposit":
      if (!(sol >= 0.02 && sol <= 1000)) return "Refused: deposit amount must be between 0.02 and 1000 SOL.";
      A.push({ kind: "deposit", amountSol: sol }); return "Card shown. Nothing happens unless the user presses the button and approves in their wallet.";
    case "propose_withdraw": {
      const all = input?.amount_sol == null;
      if (!all && !(sol > 0 && sol <= 1000)) return "Refused: withdraw amount must be above 0 (or null for everything).";
      A.push({ kind: "withdraw", amountSol: all ? null : sol }); return "Card shown (to the user's own connected wallet). Nothing happens unless they press the button.";
    }
    case "propose_auction_bid": {
      const id = String(input?.auction_id || ""), a = (await backend.auctions()).find(x => x.id === id);
      if (!a) return "Refused: no such auction. Use list_auctions first.";
      if (a.status !== "live") return `Refused: auction ${id} is ${a.status}, not live.`;
      if (!(sol >= 0.01 && sol <= 1000)) return "Refused: a bid must be at least 0.01 SOL.";
      A.push({ kind: "auction_bid", auctionId: id, title: a.title, amountSol: sol }); return "Card shown. Nothing happens unless the user presses the button.";
    }
    case "propose_private_send": {
      const to = String(input?.to || "").trim(), asset = String(input?.asset || "SOL").trim().toUpperCase(), amt = Number(input?.amount);
      if (isMint(to)) { if (!(await backend.canReceivePrivately(to))) return "Refused: that Solana address can't receive privately. Ask for their .ring name or ring: code."; }
      else if (!/^ring:/i.test(to)) {
        const n = to.toLowerCase().replace(/\.ring$/, "");
        if (!/^[a-z0-9](?:[a-z0-9-]{0,18}[a-z0-9])?$/.test(n)) return "Refused: not a .ring name or a ring: code.";
        const s = await backend.ringName(n); if (s !== "active") return `Refused: ${n}.ring is not a registered name (status: ${s}).`;
      }
      if (!(amt > 0)) return "Refused: amount must be above 0.";
      if (asset === "SOL" && amt < 0.01) return "Refused: the minimum SOL send is 0.01 SOL.";
      A.push({ kind: "private_send", to, asset, amount: amt }); return "Card shown. Fee 0.001 SOL. Nothing happens unless the user presses the button.";
    }
    case "propose_private_swap": {
      const tok = String(input?.token || "").toUpperCase(), side = input?.side === "sell" ? "sell" : "buy", amt = Number(input?.amount), pools = await backend.privateSwapPools();
      if (!pools.some(p => String(p.symbol).toUpperCase() === tok)) return `Refused: no private swap pool for ${tok}. Pools: ${pools.map(p => p.symbol).join(", ")}.`;
      if (!(amt > 0)) return "Refused: amount must be above 0.";
      A.push({ kind: "private_swap", token: tok, side, amount: amt }); return "Card shown with a live quote. Nothing happens unless the user presses the button.";
    }
    case "propose_ops_buy":
      if (!isMint(input?.mint)) return "Refused: give the token's mint address (use find_token).";
      if (!state.okMints.has(input.mint)) return "Refused: only tokens found with find_token in this answer (or already in the user's bag) can be bought. Search first and show the user the mint.";
      if (!(sol >= 0.001 && sol <= 2)) return "Refused: an Ops buy is between 0.001 and 2 SOL (the per-buy limit).";
    {
      // the safety badge the card shows (CoinGecko facts, seal.army's rules), told to the model so it can explain it
      const saf = await safetyOf(input.mint).catch(() => null);
      A.push({ kind: "ops_buy", mint: input.mint, amountSol: sol, symbol: String(input?.symbol || "").slice(0, 16), ...(saf ? { safety: { level: saf.level, flags: saf.flags } } : {}) });
      return "Card shown. The exact quote (minimum received, route, fees) appears on the card for a final confirm."
        + (saf ? ` Safety badge on the card: ${saf.level.toUpperCase()}${saf.flags.length ? " (" + saf.flags.map(f => f.text).join("; ") + ")" : ""}. Mention it briefly; these flags are Seally's own estimates from CoinGecko data.` : "");
    }
    case "propose_ops_sell": {
      const pct = Number(input?.percent);
      if (!isMint(input?.mint)) return "Refused: give the token's mint address.";
      if (![25, 50, 100].includes(pct)) return "Refused: percent must be 25, 50 or 100.";
      A.push({ kind: "ops_sell", mint: input.mint, percent: pct, symbol: String(input?.symbol || "").slice(0, 16) }); return "Card shown. The exact quote appears on the card before the final confirm.";
    }
    case "propose_ops_to_private": {
      const what = String(input?.mint || "SOL");
      if (what !== "SOL" && !isMint(what)) return "Refused: mint must be SOL or a token mint address.";
      A.push({ kind: "ops_to_private", mint: what, symbol: String(input?.symbol || what).slice(0, 16) }); return "Card shown. Nothing happens unless the user presses the button.";
    }
    case "propose_ring_register": {
      const n = String(input?.name || "").toLowerCase().replace(/\.ring$/, "");
      if (!/^[a-z0-9](?:[a-z0-9-]{2,18}[a-z0-9])$/.test(n)) return "Refused: a name is 4–20 characters: a–z, 0–9 and - (not first or last).";
      const s = await backend.ringName(n); if (s !== "free") return `Refused: ${n}.ring is not free (status: ${s}).`;
      A.push({ kind: "ring_register", name: n }); return "Card shown (0.1 SOL from the private balance). Nothing happens unless the user presses the button.";
    }
  }
  return "Unknown tool.";
}
