// Seally demo server: sign-in with a Solana wallet, the signed-in wallet's bag (CoinGecko), and the chat.
//   GET  /api/nonce?addr=   the message to sign            POST /api/login {nonce, signature}  → session token
//   GET  /api/bag           the signed-in wallet's bag      POST /api/chat {mode, messages, bag?} → {reply, actions}
//   GET  /api/brief         the daily market brief          GET  /api/safety?mint=  the safety badge of a token
// Run:  cp env.example .env && edit it, then  node --env-file=.env server.mjs   (Node.js 20+)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createPublicKey, verify, randomBytes, createHmac, timingSafeEqual } from "node:crypto";
import { ask, writeBrief } from "./agent/seally.js";
import { bagOf, briefOf, safetyOf, source } from "./agent/coingecko.js";
import { backend } from "./backend/mock.js";

const PORT = Number(process.env.PORT || 8790);
const SECRET = process.env.SESSION_SECRET ? Buffer.from(process.env.SESSION_SECRET) : randomBytes(32);   // sessions die on restart without one
const isAddr = s => typeof s === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const b58 = s => { let n = 0n; for (const c of s) { const i = B58.indexOf(c); if (i < 0) throw new Error("bad address"); n = n * 58n + BigInt(i) } const o = []; while (n > 0n) { o.unshift(Number(n & 255n)); n >>= 8n } for (const c of s) { if (c === "1") o.unshift(0); else break } return Buffer.from(o) };

// sign-in: a one-time message per wallet; the signature proves the wallet, then a 2-hour HMAC token (nothing stored)
const SIGNIN = (addr, nonce, iso) => `Sign in to Seally (demo)\n\nThis proves this wallet is yours, so Seally can read its portfolio. It moves nothing and costs nothing.\n\nWallet: ${addr}\nNonce: ${nonce}\nIssued: ${iso}`;
const nonces = new Map();
let briefText = { at: "", text: "" };
const mac = s => createHmac("sha256", SECRET).update(s).digest("base64url");
const issue = addr => { const body = `${addr}.${Date.now() + 2 * 3_600_000}`; return `${body}.${mac(body)}` };
function who(req) {
  const [addr, exp, m] = String(req.headers["x-seally"] || "").split(".");
  if (!isAddr(addr) || !(Number(exp) > Date.now()) || !m) return null;
  const want = Buffer.from(mac(`${addr}.${exp}`)), got = Buffer.from(m);
  return want.length === got.length && timingSafeEqual(want, got) ? addr : null;
}
// per-IP limits (requests per minute)
const hits = new Map();
const limited = (ip, k, n) => { const key = ip + k, t = Date.now(), a = (hits.get(key) || []).filter(x => t - x < 60_000); a.push(t); hits.set(key, a); return a.length > n };
setInterval(() => { const t = Date.now(); for (const [k, a] of hits) if (!a.some(x => t - x < 60_000)) hits.delete(k); for (const [k, v] of nonces) if (v.exp < t) nonces.delete(k) }, 60_000).unref();
const body = req => new Promise((ok, no) => { let n = 0; const c = []; req.on("data", d => { n += d.length; if (n > 32_000) { no(new Error("too big")); req.destroy() } else c.push(d) }); req.on("end", () => ok(JSON.parse(Buffer.concat(c).toString("utf8") || "{}"))); req.on("error", no) });

createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"), ip = req.socket.remoteAddress || "";
  const send = (code, j) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(j)) };
  try {
    if (u.pathname === "/" || u.pathname === "/index.html") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(await readFile(new URL("./web/index.html", import.meta.url))) }
    if (u.pathname === "/api/nonce") {
      const addr = u.searchParams.get("addr"); if (!isAddr(addr)) return send(400, { error: "bad address" });
      if (limited(ip, "n", 20) || nonces.size > 20_000) return send(429, { error: "slow down" });
      const nonce = randomBytes(16).toString("hex"), message = SIGNIN(addr, nonce, new Date().toISOString());
      nonces.set(nonce, { addr, message, exp: Date.now() + 300_000 }); return send(200, { nonce, message });
    }
    if (u.pathname === "/api/login" && req.method === "POST") {
      if (limited(ip, "l", 20)) return send(429, { error: "slow down" });
      const j = await body(req), n = nonces.get(String(j.nonce)); nonces.delete(String(j.nonce));
      if (!n || n.exp < Date.now()) return send(401, { error: "sign-in expired, try again" });
      let ok = false;
      try { const key = createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), b58(n.addr)]), format: "der", type: "spki" });
        const sig = Buffer.from(String(j.signature || ""), "base64"); ok = sig.length === 64 && verify(null, Buffer.from(n.message), key, sig) } catch { }
      return ok ? send(200, { token: issue(n.addr), addr: n.addr }) : send(401, { error: "signature check failed" });
    }
    if (u.pathname === "/api/bag") {
      const addr = who(req); if (!addr) return send(401, { error: "sign in first" });
      if (limited(ip, "b", 20)) return send(429, { error: "slow down" });
      return send(200, await bagOf(addr));
    }
    // daily brief: CoinGecko numbers + Seally's lines, one model call per 30-minute snapshot
    if (u.pathname === "/api/brief") {
      if (limited(ip, "r", 20)) return send(429, { error: "slow down" });
      const data = await briefOf();
      if (briefText.at !== data.at) briefText = { at: data.at, text: await writeBrief(data).catch(() => "") };
      return send(200, { ...data, text: briefText.text });
    }
    if (u.pathname === "/api/safety") {
      const m = u.searchParams.get("mint"); if (!isAddr(m)) return send(400, { error: "mint=<address>" });
      if (limited(ip, "s", 30)) return send(429, { error: "slow down" });
      return send(200, await safetyOf(m));
    }
    if (u.pathname === "/api/chat" && req.method === "POST") {
      const addr = who(req);
      if (limited(ip, "c", addr ? 20 : 6)) return send(429, { error: "a few questions a minute, soldier" });
      const j = await body(req), mode = j.mode === "private" ? "private" : "public";
      if (mode === "private" && !addr) return send(401, { error: "sign in first" });
      // public mode: the bag is read here for the signed-in wallet, never taken from the page.
      // private mode: the page sends the summary it built after unlocking the private wallet (the server never sees it otherwise).
      const bag = mode === "public" ? (addr ? await bagOf(addr).catch(() => ({ holdings: [] })) : { holdings: [] }) : j.bag;
      return send(200, await ask({ mode, wallet: addr, bag, messages: Array.isArray(j.messages) ? j.messages : [], backend }));
    }
    send(404, { error: "not found" });
  } catch (e) { console.log("error", u.pathname, String(e?.message || e).slice(0, 200)); send(500, { error: "something went wrong, try again" }) }
}).listen(PORT, () => console.log(`Seally demo on http://127.0.0.1:${PORT} · market data: ${source}`));
