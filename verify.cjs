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
  "overview.png": "91736728311a7035d1752b7b11babe5ae69e2468e91da78c8faeaf1fcf7468e9",
  "new.png": "7dc504a081162d93bcb3dd769ffbe607b51fe495237be29c1f104db14968d0a5",
  "returning.png": "61103c1f93881309f7470e5d77374f2c2e14933b71bc0a09e9791656b42ebd9e",
  "channels.png": "a5e6a7f1dae5573d35eea01dba261d199a08e44e72c7455528c1bf19f88570e6",
  "journey.png": "1c085ee2b9c9d6d288ca6e81d387fa9079df60aa8424b7fe016703aad5a931c4",
  "live.png": "f815147a4bb79975c658ce73c1ed684b0dd3633184755e0cb4a604a9d44899e4",
  "filters.gif": "576d8d5030b9a7c8ae1f7044ae65b022058b1c9a102800b146be9ec7d1159465"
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
assert.deepEqual([...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1]), ["demo.js?v=stars1", "dashboard.js?v=stars1"]);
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
  const orders = group(m + "|*|*|*|*");
  for (const row of orders) {
    const [tasks, done, badges, points, firstTasks, firstDone, firstBadges, firstPoints] = row.slice(35);
    assert(tasks >= 4 * row[2] && tasks <= 12 * row[2]);
    assert(tasks >= done && done >= badges && badges >= 0);
    assert.equal(points, 5 * done + 3 * badges);
    assert(firstTasks <= tasks && firstDone <= done && firstBadges <= badges);
    assert.equal(firstPoints, 5 * firstDone + 3 * firstBadges);
    assert(row[43] + row[44] <= points);
  }
  for (const h of [1, 3, 6, 12]) {
    const rows = Object.values(db.journeys[m + ":" + h]).flat();
    const initial = group((m - h) + "|*|*|*|*");
    const base = initial.reduce((sum, r) => sum + r[1], 0);
    assert.equal(rows.length, base);
    assert.equal(rows.reduce((s,r) => s + r[9], 0), initial.reduce((s,r) => s + r[38], 0));
    assert(rows.every(r => r[1] || (!r[7] && !r[8])));
    if (h === 1) assert.equal(rows.filter(r => r[1]).length, orders.reduce((sum, r) => sum + r[4] + r[5], 0));
  }
}
vm.runInContext(ui, context);
for (const [tab, title] of [
  ["经营总览","新老客增长与积分贡献"], ["新客质量","新客任务与徽章"],
  ["老客经营","老客增长来源"], ["直客与付费","客群来源与贡献"],
  ["用户迁移与价值","客群累计贡献"]
]) {
  root.findButton(tab).events.click();
  assert(root.text.includes(title), title);
  assert(root.text.includes("星积分"), tab);
  assert(!/NaN|Infinity|undefined/.test(root.text), tab);
  if (root.findButton("徽章")) {
    root.findButton("徽章").events.click();
    assert(root.text.includes("徽章获取率"));
    root.findButton("完成").events.click();
    assert(root.text.includes("任务完成率"));
  }
}
console.log("OK: static files, fictional rewards, 48 cohorts, 5 dashboard tabs");
