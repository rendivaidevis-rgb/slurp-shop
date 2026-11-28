const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "123";
const DATA_DIR = process.env.DATA_DIR || __dirname;
const DATA_FILE = path.join(DATA_DIR, "inventory.json");
const SECRET_FILE = path.join(DATA_DIR, ".session-secret");
const SESSION_TTL_MS = 43200 * 1000;
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp" };

function getSessionSecret() {
  try {
    const existing = fs.readFileSync(SECRET_FILE, "utf8").trim();
    if (existing.length >= 32) return existing;
  } catch {}
  const generated = crypto.randomBytes(32).toString("hex");
  try {
    fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true });
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  } catch {}
  return generated;
}
const SESSION_SECRET = getSessionSecret();

function signSession() {
  const exp = String(Date.now() + SESSION_TTL_MS);
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(exp).digest("hex");
  return `${exp}.${sig}`;
}
function verifySession(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [exp, sig] = parts;
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum < Date.now()) return false;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(exp).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function readItems() {
  // Recover from a damaged/incomplete main file using the last known-good backup.
  for (const file of [DATA_FILE, DATA_FILE + ".bak"]) {
    try {
      const data = JSON.parse(fs.readFileSync(file, "utf8"));
      if (Array.isArray(data)) return data;
    } catch {}
  }
  return [];
}
function writeItems(items) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const serialized = JSON.stringify(items, null, 2);
  const tmp = DATA_FILE + ".tmp";
  // Write and flush the complete new inventory before replacing the live file.
  const fd = fs.openSync(tmp, "w");
  try {
    fs.writeFileSync(fd, serialized, "utf8");
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  // Keep a recoverable copy of the previous valid inventory.
  try {
    const previous = fs.readFileSync(DATA_FILE, "utf8");
    JSON.parse(previous);
    fs.writeFileSync(DATA_FILE + ".bak", previous);
  } catch {}
  try {
    fs.renameSync(tmp, DATA_FILE);
  } catch {
    fs.copyFileSync(tmp, DATA_FILE);
    try { fs.unlinkSync(tmp); } catch {}
  }
}
function send(res, status, body, headers={}) {
  res.writeHead(status, { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store, no-cache, must-revalidate", "Pragma":"no-cache", ...headers });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => { raw += chunk; if (raw.length > 14_000_000) { reject(new Error("Request too large")); req.destroy(); } });
    req.on("end", () => { try { resolve(JSON.parse(raw || "{}")); } catch { reject(new Error("Invalid JSON")); } });
    req.on("error", reject);
  });
}
function cookie(req, key) {
  const part = (req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith(key + "="));
  return part ? decodeURIComponent(part.slice(key.length + 1)) : "";
}
function isAdmin(req) { return verifySession(cookie(req, "slurp_session")); }
function clean(value, max=500) { return String(value ?? "").trim().slice(0, max); }
function publicItem(item) {
  return { id:item.id, category:item.category || "accounts", vbucks:item.vbucks ?? null, name:item.name, platform:item.platform, skins:item.skins, price:item.price, currency:item.currency, status:item.status, description:item.description, level:item.level, rarity:item.rarity, emotes:item.emotes, pickaxes:item.pickaxes, gliders:item.gliders, backblings:item.backblings, wraps:item.wraps, images:item.images || [], createdAt:item.createdAt };
}
function validItem(input) {
  const category = input.category === "vbucks" ? "vbucks" : "accounts";
  const vbucks = input.vbucks === "" || input.vbucks == null ? null : Number(input.vbucks);
  const name = clean(input.name, 60) || (category === "vbucks" ? "V-Bucks" : "");
  const status = ["Available","Reserved","Sold"].includes(input.status) ? input.status : "Available";
  const platform = ["PC","PlayStation","Xbox","Nintendo Switch","Other"].includes(input.platform) ? input.platform : "Other";
  const currency = ["USD","EUR","GBP","MDL"].includes(input.currency) ? input.currency : "USD";
  const price = input.price === "" || input.price == null ? null : Number(input.price);
  const skins = input.skins === "" || input.skins == null ? null : Number(input.skins);
  if (!name) throw new Error("Display name is required.");
  if (category === "vbucks" && (vbucks === null || !Number.isInteger(vbucks) || vbucks < 1 || vbucks > 10000000)) throw new Error("Enter a valid V-Bucks amount.");
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 10000000)) throw new Error("Enter a valid price.");
  if (skins !== null && (!Number.isInteger(skins) || skins < 0 || skins > 99999)) throw new Error("Enter a valid skin count.");
  const images = Array.isArray(input.images) ? input.images.slice(0, 6).map(src => {
    if (typeof src !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src)) throw new Error("Screenshots must be PNG, JPG or WEBP images.");
    if (src.length > 2_100_000) throw new Error("Each screenshot must be under about 1.5 MB. Resize large images and try again.");
    return src;
  }) : [];
  return { category, vbucks: category === "vbucks" ? vbucks : null, name, platform, skins: category === "accounts" ? skins : null, price, currency, status, description:clean(input.description, 1000), level:clean(input.level,30), rarity:clean(input.rarity,60), emotes:clean(input.emotes,100), pickaxes:clean(input.pickaxes,100), gliders:clean(input.gliders,100), backblings:clean(input.backblings,100), wraps:clean(input.wraps,100), images };
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/api/stock" && req.method === "GET") {
    const items = readItems().map(publicItem);
    return send(res, 200, { items });
  }
  if (url.pathname === "/api/admin/status" && req.method === "GET") return send(res, 200, { authenticated:isAdmin(req) });
  if (url.pathname === "/api/admin/login" && req.method === "POST") {
    try {
      const body = await readBody(req);
      if (ADMIN_PASSWORD === "change-this-password") return send(res, 503, { error:"Set ADMIN_PASSWORD before using the admin login." });
      const supplied = Buffer.from(String(body.password || ""));
      const expected = Buffer.from(ADMIN_PASSWORD);
      if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return send(res, 401, { error:"Incorrect password." });
      const token = signSession();
      return send(res, 200, { ok:true }, { "Set-Cookie":`slurp_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${process.env.NODE_ENV === "production" ? "; Secure" : ""}` });
    } catch (e) { return send(res, 400, { error:e.message }); }
  }
  if (url.pathname === "/api/admin/logout" && req.method === "POST") {
    return send(res, 200, { ok:true }, { "Set-Cookie":"slurp_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" });
  }
  if (url.pathname.startsWith("/api/admin/")) {
    if (!isAdmin(req)) return send(res, 401, { error:"Admin login required." });
    if (url.pathname === "/api/admin/items" && req.method === "GET") return send(res, 200, { items:readItems() });
    if (url.pathname === "/api/admin/items" && req.method === "POST") {
      try {
        const body = await readBody(req), item = validItem(body);
        item.id = crypto.randomUUID();
        item.reference = clean(body.reference, 40);
        item.createdAt = new Date().toISOString();
        const items = readItems(); items.unshift(item); writeItems(items);
        return send(res, 201, { item });
      } catch(e) { return send(res, 400, { error:e.message }); }
    }
    const match = url.pathname.match(/^\/api\/admin\/items\/([a-f0-9-]+)$/i);
    if (match && req.method === "PUT") {
      try {
        const body = await readBody(req), items = readItems(), index = items.findIndex(x => x.id === match[1]);
        if (index < 0) return send(res, 404, { error:"Account not found." });
        const item = validItem(body);
        items[index] = { ...items[index], ...item, reference:clean(body.reference,40) };
        writeItems(items); return send(res, 200, { item:items[index] });
      } catch(e) { return send(res, 400, { error:e.message }); }
    }
    if (match && req.method === "DELETE") {
      const items = readItems(), next = items.filter(x => x.id !== match[1]);
      if (next.length === items.length) return send(res, 404, { error:"Account not found." });
      writeItems(next); return send(res, 200, { ok:true });
    }
    return send(res, 404, { error:"Not found." });
  }
  const requested = (url.pathname === "/" || url.pathname === "/admin" || url.pathname === "/admin/") ? "index.html" : path.basename(url.pathname);
  const file = path.join(__dirname, "public", requested);
  if (!file.startsWith(path.join(__dirname, "public"))) return send(res, 403, { error:"Forbidden" });
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type":MIME[path.extname(file)] || "application/octet-stream", "Cache-Control":"no-cache" });
    res.end(data);
  });
});
server.listen(PORT, () => console.log(`Slurp Stock running on port ${PORT}`));
