"use strict";
// Run with Node.js. No package downloads, environment variables or external inputs.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const allowed = [".gitignore", "README.md", "dashboard.js", "demo.js", "index.html", "verify.cjs"];
const read = file => fs.readFileSync(path.join(__dirname, file), "utf8");
assert.deepEqual(fs.readdirSync(__dirname).filter(f => f !== ".git").sort(), allowed);
for (const file of allowed) {
  const stat = fs.lstatSync(path.join(__dirname, file));
  assert(stat.isFile() && stat.size < 180000, file);
  assert(!read(file).includes("\0"));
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
