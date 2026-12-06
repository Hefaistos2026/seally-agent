// Everything Seally knows about markets comes from the CoinGecko API (server-side; the key never reaches the browser).
//   bagOf(address)   the signed-in wallet's public holdings in USD, with realized/unrealized P&L
//                    paid plans: CoinGecko onchain wallet balances + PnL endpoints
//                    Demo key / no key: Solana RPC balances priced with CoinGecko onchain token prices
//   findToken(q)     token search for buys: CoinGecko onchain pool search, the most liquid pool per token
const KEY = process.env.COINGECKO_KEY || "", PLAN = process.env.COINGECKO_PLAN || "demo";
const BASE = KEY ? `https://${PLAN === "pro" ? "pro-api" : "api"}.coingecko.com/api/v3/onchain` : "https://api.geckoterminal.com/api/v2";
const HDR = KEY ? { [PLAN === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key"]: KEY } : {};
const RPC = process.env.SOLANA_RPC || "https://api.mainnet-beta.solana.com";
const WSOL = "So11111111111111111111111111111111111111112", NATIVE = "11111111111111111111111111111111";
const num = x => (x == null || x === "" ? null : Number(x));

async function cg(path) {
  const r = await fetch(BASE + path, { headers: { accept: "application/json", ...HDR }, signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`CoinGecko ${r.status}`);
  return r.json();
}
const cache = new Map();
function cached(key, ttl, f) {
  const c = cache.get(key); if (c && Date.now() - c.t < ttl) return c.v;
  const v = f(); cache.set(key, { t: Date.now(), v }); v.catch(() => cache.delete(key));
  if (cache.size > 5000) cache.clear();
  return v;
}

export const source = KEY ? `CoinGecko API (${PLAN})` : "CoinGecko onchain data via the keyless GeckoTerminal API";

// price, 24h change and liquidity of up to 30 mints in one call
export async function prices(mints) {
  if (!mints.length) return {};
  const a = (await cg(`/simple/networks/solana/token_price/${mints.slice(0, 30).join(",")}?include_24hr_price_change=true&include_total_reserve_in_usd=true`)).data?.attributes || {};
  const out = {};
  for (const m of mints) { const p = num(a.token_prices?.[m]); if (p != null) out[m] = { price: p, change24h: num(a.h24_price_change_percentage?.[m]), liquidity: num(a.total_reserve_in_usd?.[m]) } }
  return out;
}

async function rpc(method, params) {
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(12_000) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
}

async function bag(addr) {
  if (KEY && PLAN === "pro") {
    // CoinGecko onchain wallet API: balances (native SOL shows as 111…1) + per-token P&L (wrapped SOL)
    const [b, p] = await Promise.all([cg(`/wallets/${addr}/balances?networks=solana`), cg(`/wallets/${addr}/pnl?networks=solana`).catch(() => null)]);
    const mintOf = x => (x.token_type === "native" || x.address === NATIVE ? WSOL : x.address);
    const pnl = new Map((p?.data?.attributes?.token_stats || []).map(x => [mintOf(x), x]));
    const holdings = (b?.data?.attributes?.balances || []).filter(a => a.coingecko_coin_id || a.price_usd != null).map(a => {
      const m = mintOf(a), q = pnl.get(m) || {};
      return { mint: m, symbol: String(a.symbol || "").slice(0, 16), name: String(a.name || "").slice(0, 40), amount: num(a.balance), usd: num(a.value_usd), price: num(a.price_usd),
        change24h: num(a.h24_price_change_percentage), liquidity: num(a.total_reserve_in_usd), realized: num(q.realized_pnl_usd), unrealized: num(q.unrealized_pnl_usd) };
    }).filter(h => h.amount > 0).sort((x, y) => (y.usd ?? -1) - (x.usd ?? -1));
    return { holdings, source: "CoinGecko wallet API", pnl: !!p };
  }
  // Solana RPC for the balances, CoinGecko for the prices
  const [lam, t1, t2] = await Promise.all([
    rpc("getBalance", [addr]),
    rpc("getTokenAccountsByOwner", [addr, { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" }, { encoding: "jsonParsed" }]),
    rpc("getTokenAccountsByOwner", [addr, { programId: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb" }, { encoding: "jsonParsed" }]),
  ]);
  const toks = new Map([[WSOL, (lam?.value || 0) / 1e9]]);
  for (const acc of [...(t1?.value || []), ...(t2?.value || [])]) {
    const i = acc.account?.data?.parsed?.info, amt = Number(i?.tokenAmount?.uiAmount || 0);
    if (i?.mint && amt > 0 && i.tokenAmount.decimals > 0) toks.set(i.mint, (toks.get(i.mint) || 0) + amt);
  }
  const mk = await prices([...toks.keys()]).catch(() => ({}));
  const holdings = [...toks].map(([m, amount]) => { const k = mk[m] || {}; return { mint: m, symbol: m === WSOL ? "SOL" : "", amount, usd: k.price != null ? amount * k.price : null, price: k.price ?? null, change24h: k.change24h ?? null, liquidity: k.liquidity ?? null } })
    .filter(h => h.amount > 0 && h.price != null).sort((x, y) => (y.usd ?? -1) - (x.usd ?? -1)).slice(0, 30);
  return { holdings, source: "Solana RPC + CoinGecko onchain prices", pnl: false };
}
export const bagOf = addr => cached("b" + addr, 60_000, () => bag(addr));

// the base assets by their canonical mints: a search for "usdc" must never land on a look-alike
const CORE = { sol: WSOL, wsol: WSOL, usdc: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", usdt: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB" };
async function byMint(mint) {
  const j = await cg(`/networks/solana/tokens/${mint}?include=top_pools`), a = j.data?.attributes; if (!a) return [];
  const p = j.included?.[0]?.attributes || {};
  return [{ mint, symbol: String(a.symbol || "").slice(0, 16), name: String(a.name || "").slice(0, 40), pool: String(p.name || "").slice(0, 40), liquidityUsd: Math.round(Number(a.total_reserve_in_usd) || 0),
    fdvUsd: Math.round(Number(a.fdv_usd) || 0), priceUsd: num(a.price_usd), listedOnCoinGecko: !!a.coingecko_coin_id, exact: true }];
}
async function search(q) {
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(q)) return byMint(q);           // a pasted mint: that exact token
  if (CORE[q.toLowerCase()]) return byMint(CORE[q.toLowerCase()]);
  // a name or ticker: the pool search is fuzzy and full of look-alikes. Ranking: tokens with a CoinGecko coin page and an
  // exact ticker/name match first, then any token with a coin page, then exact matches, then the most liquid
  const j = await cg(`/search/pools?query=${encodeURIComponent(q)}&network=solana&include=base_token`), by = new Map();
  const toks = new Map((j.included || []).map(t => [t.id, t.attributes || {}])), lq = q.toLowerCase();
  for (const p of j.data || []) {
    const id = p.relationships?.base_token?.data?.id || "", mint = String(id).replace(/^solana_/, ""), a = p.attributes || {}, t = toks.get(id) || {}, liq = Number(a.reserve_in_usd) || 0;
    if (!mint || (by.get(mint)?.liquidityUsd ?? -1) >= liq) continue;
    const exact = String(t.symbol || "").toLowerCase() === lq || String(t.name || "").toLowerCase() === lq;
    by.set(mint, { mint, symbol: String(t.symbol || "").slice(0, 16), name: String(t.name || "").slice(0, 40), pool: String(a.name || "").slice(0, 40), liquidityUsd: Math.round(liq),
      fdvUsd: Math.round(Number(a.fdv_usd) || 0), priceUsd: Number(a.base_token_price_usd) || null, listedOnCoinGecko: !!t.coingecko_coin_id, exact });
  }
  const rank = x => (x.listedOnCoinGecko && x.exact ? 3 : x.listedOnCoinGecko ? 2 : x.exact ? 1 : 0);
  return [...by.values()].sort((x, y) => (rank(y) - rank(x)) || (y.liquidityUsd - x.liquidityUsd)).slice(0, 5);
}
export function findToken(q) { q = String(q || "").trim().slice(0, 50); return q ? cached("s" + q.toLowerCase(), 300_000, () => search(q)) : Promise.resolve([]) }

// Safety badge before a buy: CoinGecko token facts + the token's own pools, turned into flags by seal.army's rules
// (our estimates, not CoinGecko's verdict). level: ok | caution | risk.
async function safety(mint) {
  // liquidity = the token's own reserve across its pools (the same number the price and search answers carry)
    const [info, pools, tok] = await Promise.all([cg(`/networks/solana/tokens/${mint}/info`), cg(`/networks/solana/tokens/${mint}/pools?page=1`).catch(() => null), cg(`/networks/solana/tokens/${mint}`).catch(() => null)]);
  const a = info.data?.attributes || {}, h = a.holders || {}, own = (pools?.data || []).filter(p => p.relationships?.base_token?.data?.id === `solana_${mint}`);
  const liq = Number(tok?.data?.attributes?.total_reserve_in_usd) || 0, born = own.map(p => Date.parse(p.attributes?.pool_created_at)).filter(Number.isFinite);
  const ageDays = born.length ? Math.floor((Date.now() - Math.min(...born)) / 86_400_000) : null;
  const set = v => (v == null || v === "no" ? false : v === "yes" ? true : typeof v === "string" && v.length > 20 ? true : null);
  const f = { symbol: String(a.symbol || "").slice(0, 16), score: num(a.gt_score), listedOnCoinGecko: !!a.coingecko_coin_id, holders: num(h.count), top10: num(h.distribution_percentage?.top_10),
    mintAuthority: set(a.mint_authority), freezeAuthority: set(a.freeze_authority), honeypot: a.is_honeypot === "yes" ? true : a.is_honeypot === "no" ? false : null, liquidityUsd: Math.round(liq), poolAgeDays: ageDays };
  const flags = [], add = (level, text) => flags.push({ level, text });
  if (a.coingecko_coin_id === "wrapped-solana") add("info", "SOL: Solana's own token");
  else if (a.coingecko_coin_id === "usd-coin" || a.coingecko_coin_id === "tether") add("info", "regulated stablecoin: the issuer can freeze and mint");
  else {
    if (f.honeypot) add("risk", "flagged as a honeypot: you may not be able to sell");
    if (f.freezeAuthority) add("risk", "freeze authority is set: your tokens can be frozen");
    if (f.mintAuthority) add("caution", "mint authority is set: more supply can be created");
    if (liq < 5_000) add("risk", `very thin liquidity ($${Math.round(liq).toLocaleString("en")})`); else if (liq < 50_000) add("caution", `thin liquidity ($${Math.round(liq).toLocaleString("en")})`);
    if (ageDays != null && ageDays < 3) add("caution", ageDays === 0 ? "pool created today" : `pool only ${ageDays} day${ageDays > 1 ? "s" : ""} old`);
    if (f.top10 != null && f.top10 > 50 && !(f.holders > 100_000)) add("caution", `top 10 holders own ${Math.round(f.top10)}%`);
    if (f.holders != null && f.holders < 200) add("caution", `only ${f.holders} holders`);
    if (f.score != null && f.score < 30) add("caution", `low CoinGecko score (${Math.round(f.score)}/100)`);
  }
  const level = flags.some(x => x.level === "risk") ? "risk" : flags.some(x => x.level === "caution") ? "caution" : "ok";
  return { mint, level, flags, facts: f };
}
export const safetyOf = mint => cached("k" + mint, 600_000, () => safety(mint));

// The daily brief's numbers: SOL, $ARMY and CoinGecko's trending Solana pools, keeping only tokens with a CoinGecko coin
// page and $100k+ liquidity (no fresh rugs or junk names), each with its safety level
const ARMY = "ARMYxiiNbzToMCrhH6dNE5rb5oq2v8iGZUx6uHfcopQh";
async function brief() {
  const [mk, tr] = await Promise.all([prices([WSOL, ARMY]), cg(`/networks/solana/trending_pools?include=base_token&duration=24h`).catch(() => null)]);
  const inc = new Map((tr?.included || []).map(t => [t.id, t.attributes || {}])), seen = new Set(), trending = [];
  for (const p of tr?.data || []) {
    const a = p.attributes || {}, id = p.relationships?.base_token?.data?.id || "", t = inc.get(id) || {}, m = String(id).replace(/^solana_/, "");
    if (!t.coingecko_coin_id || seen.has(m) || m === WSOL || (Number(a.reserve_in_usd) || 0) < 100_000) continue;
    seen.add(m); trending.push({ mint: m, symbol: String(t.symbol || "").slice(0, 12), change24h: num(a.price_change_percentage?.h24), liquidity: Math.round(Number(a.reserve_in_usd) || 0) });
    if (trending.length >= 3) break;
  }
  await Promise.all(trending.map(async x => { x.safety = (await safetyOf(x.mint).catch(() => null))?.level || null }));
  return { at: new Date().toISOString(), sol: mk[WSOL] || null, army: mk[ARMY] || null, trending };
}
export const briefOf = () => cached("brief", 1_800_000, brief);
