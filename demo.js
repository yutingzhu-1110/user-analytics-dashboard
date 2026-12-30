"use strict";

// Fictional retail sandbox. All inputs, including the calendar, are defined here.
const demo = (() => {
  let seed = 42;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }
  const pick = items => items[Math.floor(random() * items.length)];
  const sites = ["*", "云湾", "星岛", "松原城", "月谷"];
  const channels = ["*", "direct", "橙色联盟", "短片", "橱窗广告", "主题推广", "内容推广", "Others"];
  const products = ["Books", "Home", "Tech", "Craft", "Prints", "Gifts", "Others"];
  const family = p => [0, 1, 2, 3, 3, 3, 4][products.indexOf(p)];
  const kind = c => c === "direct" ? 1 : c === "Others" ? 4 : 2;
  const monthStart = m => Date.UTC(2041, m - 1, 1) / 86400000;
  const periods = {}, months = {}, journeys = {}, journeyIndex = {};
  const population = [];
  const last = 12;
  function add(map, key, item) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  let delayed = [];
  // A warm-up period gives even the first visible month a comparison cohort.
  for (let m = -16; m <= last; m++) {
    const start = monthStart(m);
    const days = m === last ? 18 : monthStart(m + 1) - start;
    const visits = [], sales = new Map(), ledger = delayed;
    delayed = [];
    for (let n = 0; n < 125 + (m + 16) * 4; n++) {
      population.push({ first: m, s: pick(sites.slice(1)), preferred: pick(products), loyalty: random(), dates: [] });
    }
    for (const person of population) {
      const fresh = person.first === m;
      if (!fresh && random() > 0.56 * days / 30) continue;
      const purchase = fresh || random() < 0.18 + 0.52 * person.loyalty;
      const quantity = purchase ? 1 + Number(random() < 0.35) + Number(random() < 0.13) : 1;
      const dates = Array.from({ length: quantity }, () => start + Math.floor(random() * days)).sort((a, b) => a - b);
      for (const day of dates) {
        const s = person.s;
        const p = random() < 0.46 ? person.preferred : pick(products);
        const g = p === "Others" ? "U" : pick(["D", "I"]);
        const c = random() < 0.35 ? "direct" : pick(channels.slice(2));
        const r = random() < 0.6 ? c : pick(channels.slice(1));
        const item = { person, m, day, s, p, g, c, r };
        visits.push(item);
        if (!purchase) continue;
        item.first = !person.dates.length;
        if (item.first) person.origin = { c, p };
        person.dates.push(day);
        item.gmv = 10 + Math.floor(random() * 600);
        item.rev = Math.round(item.gmv * (0.1 + random() * 0.3));
        item.cm = item.rev - 12 - Math.round(random() * (kind(c) === 2 ? 70 : 25));
        item.unlinked = random() < 0.03 ? pick([30, 31]) : 0;
        add(sales, person, item);
        if (random() < 0.1) delayed.push({ ...item, day: monthStart(m + 1) });
        else ledger.push(item);
      }
    }
    function snapshot(key, end) {
      periods[key] = new Date(end * 86400000).toISOString().slice(0, 10);
      const buyers = new Map(), balances = new Map();
      for (const [person, all] of sales) {
        const orders = all.filter(o => o.day <= end);
        if (!orders.length) continue;
        const mask = orders.reduce((b, o) => b | kind(o.c), 0);
        const group = (person.first === m ? 10 : 0) + (mask === 7 ? 3 : mask);
        buyers.set(person, { orders, group });
      }
      const booked = ledger.filter(o => o.day <= end);
      for (const o of booked) {
        if (o.unlinked) continue;
        const a = balances.get(o.person) || { cm: 0, prior: 0, gmv: 0 };
        a.cm += o.cm;
        a.gmv += o.gmv;
        if (o.m < m) a.prior += o.cm;
        balances.set(o.person, a);
      }
      months[key] = { m, end, buyers, balances, booked, visits: visits.filter(o => o.day <= end) };
    }
    snapshot(m, start + days - 1);
    if (m === last - 1 || m === last - 12) snapshot(1000 + m, start + 17);
  }

  function matches(o, s, p, c, r, g) {
    return (s === "*" || s === o.s) && (p === "*" || p === o.p || p === "Art" && family(o.p) === 3) &&
      (c === "*" || c === o.c) && (r === "*" || r === o.r) && (g === "*" || g === o.g);
  }
  function slot(rows, code, width) {
    if (!rows.has(code)) rows.set(code, [code, ...Array(width - 1).fill(0)]);
    return rows.get(code);
  }
  const groups = new Map(), audience = new Map();
  function group(key) {
    if (groups.has(key)) return groups.get(key);
    const [period, s, p, source, g] = key.split("|");
    const [c, r = "*"] = source.startsWith("R") ? ["*", source.slice(1)] : source.split("~");
    const selected = o => matches(o, s, p, c, r, g);
    const orders = new Map(), ledger = new Map(), seen = new Set();
    const month = months[period];
    if (!month) return [[], []];
    const previous = months[month.m - 1];
    for (const [person, buyer] of month.buyers) {
      const items = buyer.orders.filter(selected);
      if (!items.length) continue;
      const row = slot(orders, buyer.group, 35);
      const direct = items.filter(o => kind(o.c) === 1).length;
      const paid = items.filter(o => kind(o.c) === 2).length;
      const first = items.some(o => o.first);
      const later = items.some(o => !o.first);
      row[1]++;
      row[2] += items.length;
      row[3] += Number(items.length >= 2);
      if (previous?.buyers.get(person)?.orders.some(selected)) row[person.first === month.m - 1 ? 5 : 4]++;
      row[6] += direct;
      row[7] += paid;
      row[7 + channels.indexOf(person.origin.c)]++;
      row[15 + family(person.origin.p)]++;
      const age = monthStart(month.m) - person.dates[0];
      row[20 + [90, 360, 720, 1080, Infinity].findIndex(n => age <= n)]++;
      const flow = buyer.orders.map(o => kind(o.c));
      if (flow.includes(1) && flow.includes(2)) {
        row[flow.indexOf(1) < flow.indexOf(2) ? 25 : 26]++;
        const bias = flow.filter(i => i === 1).length - flow.filter(i => i === 2).length;
        row[27] += Number(bias > 0);
        row[28] += Number(bias === 0);
      }
      [first, first && later, later, direct && paid, direct, paid].forEach((v, i) => row[29 + i] += Number(Boolean(v)));
    }
    for (const item of month.booked) {
      if (!selected(item)) continue;
      const code = item.unlinked || month.buyers.get(item.person)?.group || 0;
      const row = slot(ledger, code, 16);
      if (!item.unlinked && !seen.has(item.person)) {
        seen.add(item.person);
        row[1]++;
      }
      row[2] += Number(code !== 31);
      const amounts = [item.cm, item.rev, item.gmv, 1, Math.round(item.rev * 0.9)];
      amounts.forEach((v, i) => {
        row[3 + i] += v;
        if (item.first) row[8 + i] += v;
      });
      if (kind(item.c) <= 2) row[12 + kind(item.c)] += item.cm;
      if (item.m === month.m && !item.unlinked) row[15]++;
    }
    const total = [99, ...Array(15).fill(0)];
    for (const row of ledger.values()) for (let i = 1; i < 16; i++) total[i] += row[i];
    const value = [[...orders.values()], ledger.size ? [total, ...ledger.values()] : []];
    groups.set(key, value);
    return value;
  }
  function visits(m, { s, p, r, g }) {
    const key = [m, s, p, r, g].join("|");
    if (!audience.has(key)) {
      const people = new Set();
      for (const o of months[m]?.visits || []) if (matches(o, s, p, "*", r, g)) people.add(o.person);
      audience.set(key, people.size);
    }
    return audience.get(key);
  }

  // Anchor each fictional shopper once, then follow all future categories and channels.
  const tier = a => !a ? 0 : a.cm <= 0 ? 1 : a.cm < 100 ? 2 : 3;
  for (let m = 1; m <= last; m++) for (const h of [1, 3, 6, 12]) {
    const index = m + ":" + h, rows = journeys[index] = {};
    const base = months[m - h], end = months[m];
    for (const [person, buyer] of base.buyers) {
      const entry = buyer.orders[0];
      const key = [entry.s, entry.p, entry.c, entry.r, entry.g].join("|");
      const current = end.buyers.get(person);
      const first = base.balances.get(person), balance = end.balances.get(person);
      let bits = 0, scope = 0, sales = 0, gmv = 0, later = 0;
      for (const o of current?.orders || []) {
        bits |= 1 << family(o.p);
        scope |= o.g === "D" ? 1 : o.g === "I" ? 2 : 4;
      }
      for (let i = m - h; i <= m; i++) {
        const amount = months[i].balances.get(person);
        gmv += amount?.gmv || 0;
        sales += months[i].buyers.get(person)?.orders.length || 0;
        if (i > m - h) later += amount?.cm || 0;
      }
      const mature = end.end - entry.day >= 30;
      (rows[key] ??= []).push([
        buyer.group, current ? current.group % 10 : 0, bits, scope, tier(first) * 4 + tier(balance),
        1, current?.orders.length || 0, balance?.cm || 0, balance?.prior || 0, first?.cm || 0,
        later, gmv, sales, Number(sales > buyer.orders.length), Number(mature),
        Number(mature && person.dates[1] - person.dates[0] <= 30)
      ]);
    }
    journeyIndex[index] = Object.keys(rows);
  }
  return { db: { periods, asof: periods[last], last, sites, channels, journeys, journeyIndex }, group, visits };
})();
