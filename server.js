// Succexxfull server: serves the app and proxies Paystack so the secret key never reaches the browser.
const http = require("http");
const fs = require("fs");
const path = require("path");

const KEY = process.env.PAYSTACK_SECRET_KEY;
const PORT = process.env.PORT || 3000;
if (!KEY) { console.error("Missing PAYSTACK_SECRET_KEY. See README.md."); process.exit(1); }

const ps = async (p) => {
  const r = await fetch("https://api.paystack.co" + p, { headers: { Authorization: "Bearer " + KEY } });
  return { status: r.status, body: await r.json() };
};
const send = (res, status, obj) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
};

let banks = null, banksAt = 0;
async function getBanks() {
  if (banks && Date.now() - banksAt < 24 * 3600 * 1000) return banks;
  const r = await ps(`/bank?country=nigeria`);
  const seen = new Set();
  banks = (r.body.data || []).filter((b) => b.active && !b.is_deleted).map((b) => ({ name: b.name, code: b.code })).filter((b) => {
    const k = b.name + "|" + b.code;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
  banksAt = Date.now();
  return banks;
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  try {
    if (u.pathname === "/api/banks") return send(res, 200, await getBanks());

    if (u.pathname === "/api/resolve") {
      const acct = u.searchParams.get("account_number") || "";
      const code = u.searchParams.get("bank_code") || "";
      if (!/^\d{10}$/.test(acct) || !/^\d{3,6}$/.test(code))
        return send(res, 400, { error: "Enter a valid 10-digit account number and bank." });
      const r = await ps(`/bank/resolve?account_number=${acct}&bank_code=${code}`);
      if (r.body.status && r.body.data) return send(res, 200, { account_name: r.body.data.account_name });
      return send(res, 404, { error: (r.body && r.body.message) || "Account not found. Check the number and bank." });
    }

    if (u.pathname === "/" || u.pathname === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(__dirname, "public", "index.html")));
    }

    // PWA assets (installable Android/iOS web app)
    const assets = {
      "/manifest.webmanifest": ["manifest.webmanifest", "application/manifest+json"],
      "/sw.js": ["sw.js", "text/javascript"],
      "/icon-192.png": ["icon-192.png", "image/png"],
      "/icon-512.png": ["icon-512.png", "image/png"],
    };
    if (assets[u.pathname]) {
      const [file, type] = assets[u.pathname];
      res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
      return res.end(fs.readFileSync(path.join(__dirname, "public", file)));
    }
    send(res, 404, { error: "Not found" });
  } catch (e) {
    console.error(e);
    send(res, 502, { error: "Name lookup is unavailable right now." });
  }
}).listen(PORT, () => console.log("Succexxfull running at http://localhost:" + PORT));
