"use strict";
// Run with Node.js. No package downloads, environment variables or external inputs.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const allowed = [".gitignore", "README.md", "dashboard.js", "demo.js", "index.html", "verify.cjs"];
const read = file => fs.readFileSync(path.join(__dirname, file), "utf8");
assert.deepEqual(fs.readdirSync(__dirname).filter(f => f !== ".git").sort(), [...allowed, "preview"].sort());
for (const file of allowed) {
  const stat = fs.lstatSync(path.join(__dirname, file));
  assert(stat.isFile() && stat.size < 180000, file);
  assert(!read(file).includes("\0"));
}
// Only publish reviewed captures from the synthetic demo, not arbitrary screenshots.
const previews = {
  "overview.png": "c4f6d409d9ae5777dbe5a3ab125bc2ee07adc19028bd2a81d6c654abc1bcf943",
  "new.png": "559326248544c19cf9df9f20428987a5b10695afde51add14fd82492f876cb80",
  "returning.png": "36552ce1ea874ffd38b3e6a53ab13ca9fafd53ad39447e7002ff977e15f7884b",
  "channels.png": "eede7986d1ab951c32d2b9e7365a96ae7ee155af9344369e4262668912f20212",
  "journey.png": "28e8dc521c8df1cc0e6355f4a46c26804cf951605c5cdba54e2bc689bca64e42",
  "live.png": "f815147a4bb79975c658ce73c1ed684b0dd3633184755e0cb4a604a9d44899e4",
  "filters.gif": "a59d2e669bc571b1f199672b445613b55bdca82aef7659eb403f479617ec57b8"
};
const previewDir = path.join(__dirname, "preview");
assert(fs.lstatSync(previewDir).isDirectory());
assert.deepEqual(fs.readdirSync(previewDir).sort(), Object.keys(previews).sort());
const readme = read("README.md");
assert(readme.includes("https://yutingzhu-1110.github.io/user-analytics-dashboard/"));
for (const [name, hash] of Object.entries(previews)) {
  const file = path.join(previewDir, name);
  const stat = fs.lstatSync(file);
  assert(stat.isFile() && stat.size < 1000000, name);
  const bytes = fs.readFileSync(file);
  assert(bytes.toString("hex").startsWith(name.endsWith(".gif") ? "474946383961" : "89504e470d0a1a0a"), name);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), hash, name);
  assert(readme.includes(`preview/${name}`), name);
}
const html = read("index.html");
assert.match(html, /connect-src 'none'/);
assert.deepEqual([...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1]), ["demo.js", "dashboard.js"]);
const ui = read("dashboard.js"), engine = read("demo.js");
for (const source of [engine, ui, html]) {
  assert(!/fetch\s*\(|XMLHttpRequest|WebSocket|localStorage|sendBeacon|data:.*base64|[a-z0-9+/]{80,}|[a-z]:\\|@[a-z\d.-]+\.[a-z]+/i.test(source));
  assert(!/https?:\/\//.test(source.replaceAll("http://www.w3.org/2000/svg", "")));
}

// Render the same scripts using a minimal DOM and exercise the actual tab callbacks.
class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.style = { setProperty() {} };
    this.events = {};
  }
  append(child) { this.children.push(child); }
  replaceChildren(...items) { this.children = items; }
  addEventListener(type, cb) { this.events[type] = cb; }
  setAttribute(key, value) { this[key] = value; }
  querySelectorAll() { return []; }
  querySelector() { return new Element("aside"); }
  get text() { return this.children.map(c => c instanceof Element ? c.text : String(c)).join(""); }
  findButton(label) {
    if (this.tag === "button" && this.text === label) return this;
    for (const child of this.children) {
      if (child instanceof Element) {
        const found = child.findButton(label);
        if (found) return found;
      }
    }
  }
}
const root = new Element("root");
const context = vm.createContext({
  document: {
    activeElement: { closest: () => null },
    getElementById: () => root, createElement: t => new Element(t),
    createElementNS: (_, t) => new Element(t), querySelectorAll: () => [],
    querySelector: selector => selector === "main" ? new Element("main") : null, addEventListener() {}
  },
  window: { addEventListener() {}, scrollTo() {} },
  getComputedStyle: () => ({}), innerHeight: 800
});
vm.runInContext(engine, context);
const { db, group } = vm.runInContext("demo", context);
for (let m = 1; m <= 12; m++) {
  const [orders, ledger] = group(m + "|*|*|*|*");
  assert.equal(ledger[0][3], ledger.slice(1).reduce((n, row) => n + row[3], 0));
  for (const h of [1, 3, 6, 12]) {
    const rows = Object.values(db.journeys[m + ":" + h]).flat();
    const base = group((m - h) + "|*|*|*|*")[0].reduce((sum, r) => sum + r[1], 0);
    assert.equal(rows.length, base);
    if (h === 1) assert.equal(rows.filter(r => r[1]).length, orders.reduce((sum, r) => sum + r[4] + r[5], 0));
  }
}
vm.runInContext(ui, context);
for (const [tab, title] of [
  ["经营总览","新老客增长与利润贡献"], ["新客质量","新客跨月复购"],
  ["老客经营","老客增长来源"], ["直客与付费","客群来源与贡献"],
  ["用户迁移与价值","客群累计贡献"]
]) {
  root.findButton(tab).events.click();
  assert(root.text.includes(title), title);
  assert(!/NaN|Infinity|undefined/.test(root.text), tab);
}
console.log("OK: static files, synthetic ledger, 48 cohorts, 5 dashboard tabs");
