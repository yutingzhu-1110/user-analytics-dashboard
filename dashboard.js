"use strict";
(()=>{
const theme={bg:{editor:"#f4f6fa",elevated:"#ffffff"},text:{primary:"#17263b",secondary:"#526781",link:"#2457bd"},
 stroke:{secondary:"#dce3ed"},fill:{quaternary:"#eaf0f7",primary:"#c8d7eb"},chart:{sequence:["#2457bd","#acc3ee","#067960","#b54d36"]}}
const useHostTheme=()=>theme

let state
function useState(start) {
  return [state || start, next => {
    const switched=(state||start).view!==next.view
    const expanded=[...document.querySelectorAll('article details[open]')].map(el=>el.querySelector("summary")?.textContent)
    state=next
    render()
    if(switched)window.scrollTo(0,0)
    else for(const el of document.querySelectorAll('article details'))if(expanded.includes(el.querySelector("summary")?.textContent))el.open=true
  }]
}
function Select({value,options,onChange,style}){
 const el=createNode("select",{style,onChange:e=>onChange(e.target.value)},options.map(o=>createNode("option",{value:o.value},o.label)))
 el.value=value
 return el
}
function createNode(tag,props,...children){
 if(typeof tag==="function")return tag(props)
 const svg=["svg","circle","polyline","title"].includes(tag)
 const node=svg?document.createElementNS("http://www.w3.org/2000/svg",tag):document.createElement(tag)
 for(const [k,v] of Object.entries(props||{})){
   if(k==="key"||v==null)continue
   if(k==="style"){for(const [prop,a] of Object.entries(v))node.style[prop]=typeof a==="number"?a+"px":a}
   else if(k.startsWith("on"))node.addEventListener(k.slice(2).toLowerCase(),v)
   else node.setAttribute(({className:"class",strokeWidth:"stroke-width",strokeLinejoin:"stroke-linejoin"})[k]||k,String(v))
 }
 for(const child of children.flat(Infinity))if(child!=null&&typeof child!=="boolean")node.append(child)
 return node
}
let anchors=[],sectionButtons=[],topOffset=0,active=-1
function updateActive(){
 let idx=0
 for(let i=0;i<anchors.length;i++)if(anchors[i].getBoundingClientRect().top<=topOffset+8)idx=i
 if(window.scrollY>1&&window.scrollY+innerHeight>=document.documentElement.scrollHeight-2)idx=anchors.length-1
 if(idx===active)return
 active=idx
 sectionButtons.forEach((b,i)=>i===idx?b.setAttribute("aria-current","true"):b.removeAttribute("aria-current"))
}
function resize(){
 const board=document.querySelector('main'),nav=board.querySelector('nav'),filters=board.querySelector('.filters')
 const filterHeight=getComputedStyle(filters).position==="sticky"?filters.offsetHeight:0
 board.style.setProperty("--filter-height",filterHeight+"px")
 topOffset=12+filterHeight+(getComputedStyle(nav).display==="flex"?nav.offsetHeight:0)
 board.style.setProperty("--anchor",topOffset+"px")
 updateActive()
}
function mountNav(root){
 const nav=root.querySelector("nav")
 anchors=[...root.querySelectorAll("article h2,article [data-module],article .scopeRows")]
 const short={"N3":"新客下单拆分","N5":"新客价值与 LTV","D1":"直客与付费交叉","D3":"客群价值拆分","R2":"业绩、复购与留存"}
 sectionButtons=anchors.map((a,i)=>{
   const id=a.querySelector('i')?.textContent||"·"
   const text=a.dataset.module||short[id]||(a.classList.contains("scopeRows")?"商品系列":a.textContent.slice(id.length))
   a.dataset.anchor=i
   const b=createNode("button",{onClick:()=>a.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})},createNode("i",{},id),text)
   nav.append(b)
   return b
 })
 active=-1
 resize()
}
window.addEventListener("resize",resize)
window.addEventListener("scroll",updateActive,{passive:true})
window.addEventListener("resize",()=>dismissKpi())
window.addEventListener("scroll",()=>dismissKpi(),{capture:true,passive:true})
document.addEventListener("keydown",e=>{if(e.key==="Escape")dismissKpi()})
document.addEventListener("pointerdown",e=>{
 if(!e.target.closest(".kpi"))dismissKpi()
 const picker=document.querySelector(".productPicker[open]")
 if(picker&&!picker.contains(e.target))picker.open=false
})
function render(){
 const root=document.getElementById("root")
 const offsets=[...root.querySelectorAll(".scroll,.metrics,.chart")].map(el=>el.scrollLeft)
 const controls="select,button:not([data-product]),.productPicker>summary"
 const focused=document.activeElement.closest(".productPicker")?.querySelector("summary")||document.activeElement
 const pos=[...root.querySelectorAll(controls)].indexOf(focused)
 root.replaceChildren(Board())
 mountNav(root)
 root.querySelectorAll(".scroll,.metrics,.chart").forEach((el,i)=>el.scrollLeft=offsets[i]??(el.matches(".chart")?el.scrollWidth:0))
 if(pos>=0)root.querySelectorAll(controls)[pos]?.focus({preventScroll:true})
 for(const select of root.querySelectorAll("select"))select.setAttribute("aria-label",select.previousElementSibling.textContent)
}
"use strict";
const db = demo.db;
const all = "*";
const labels = { "*": "全部", direct: "Direct", Books: "图书", Home: "家居", Tech: "数码", Art: "文创", Others: "其他", Craft: "手作", Prints: "版画", Gifts: "礼物", D: "标准款", I: "限定款", U: "未分类" };
const groups = [all, "Books", "Home", "Tech", "Art", "Others"];
const artItems = ["Craft", "Prints", "Gifts"];
const scopes = [all, "D", "I", "U"];
const name = (s) => labels[s] || s;
const productLabel = (p) => artItems.includes(p) && p !== "Gifts" ? "文创 / " + name(p) : name(p);
const valid = (v) => typeof v === "number" && Number.isFinite(v);
const div = (a, b) => valid(a) && b > 0 ? a / b : NaN;
const num = (v, d = 0) => valid(v) ? v.toLocaleString("zh-CN", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—";
const compact = (v) => !valid(v) ? "—" : Math.abs(v) >= 1e8 ? num(v / 1e8, 2) + "亿" : Math.abs(v) >= 1e4 ? num(v / 1e4, 2) + "万" : num(v);
const pct = (v, d = 1) => valid(v) ? num(v * 100, d) + "%" : "—";
const sign = (v) => v > 0 ? "+" : "";
const diff = (a, b, points = false) => points ? (a - b) * 100 : div(a, b) - 1;
const initial = { m: String(db.last), s: all, p: all, c: all, r: all, g: all, dim: "s", tag: "2", path: "c", mode: "列占比", method: false, rank: "users", ltab: "成交渠道", view: "总览", detail: "c", audience: "2", mix: "3", rate: "收入", acq: "渠道", metric: "", series: "规模", notice: "", lag: "1", origin: "3", bridge: "环比", target: "Home", journeyMode: "行占比" };
const viewNames = { "总览": "经营总览", "新客专项": "新客质量", "老客专项": "老客经营", "直客专项": "直客与付费", "价值与流向": "用户迁移与价值" };
const dims = { s: "市场", p: "品类", c: "成交渠道", r: "触达渠道", g: "业务细分" };
const id = (m, f, raw = false) => [m, f.s, f.p, raw || f.r === all ? f.c : f.c === all ? "R" + f.r : f.c + "~" + f.r].join("|");
const calendarKey = (m) => m >= 900 ? m - 1000 : m;
const partial = (m) => Boolean(db.periods[m]) && new Date(db.periods[m] + "T00:00:00Z").getUTCDate() !== new Date(Date.UTC(2041, calendarKey(m), 0)).getUTCDate();
const periodLabel = (m) => (db.periods[m]?.slice(0, 7).replace("-", "/") || "—") + (partial(m) ? " MTD" : "");
const tipPeriod = (m) => periodLabel(m) + (partial(m) ? ` · 1–${+db.periods[m].slice(-2)} 日` : "");
const compareKey = (m, lag) => m === db.last && db.periods[1000 + m - lag] ? 1000 + m - lag : m - lag;
const allMonths = Array.from({ length: db.last }, (_, i) => String(db.last - i));
const bucket = { 1: "纯 Direct", 2: "纯付费", 3: "Direct × 付费", 4: "仅其他", 5: "Direct + 其他", 6: "付费 + 其他", 7: "全部直客" };
const cohortLabels = (v) => v === "2" ? "全部" : v === "1" ? "新客" : "老客";
function groupRows(key) { return demo.group(key); }
function available(f) {
    if (f.view === "价值与流向")
        return entryKeys(+f.m, +f.lag, f).length > 0;
    const [orders, ledger] = groupRows(id(+f.m, f) + "|" + f.g);
    const included = (r) => f.view !== "新客专项" || Math.floor(r[0] / 10) === 1;
    return orders.some(included) || ledger.some(included);
}
const windows = [1, 3, 6, 12];
const journeyKeys = new Map();
function entryKeys(m, h, f) {
    const period = m + ":" + h;
    if (!journeyKeys.has(period))
        journeyKeys.set(period, (db.journeyIndex[period] || []).map(k => [k, ...k.split("|")]));
    return journeyKeys.get(period).filter(([, s, p, c, r, g]) => (f.s === all || f.s === s) && (f.p === all || f.p === p || f.p === "Art" && artItems.includes(p)) &&
        (f.c === all || f.c === c) && (f.r === all || f.r === r) && (f.g === all || f.g === g));
}
const zeroPath = () => ({ n: 0, orders: 0, cm: 0, historical: 0, baseCM: 0, laterCM: 0, gmv: 0, totalOrders: 0, returned: 0, mature: 0, rep30: 0, kept: 0, crossSell: 0 });
const pathList = (n) => Array.from({ length: n }, zeroPath);
function addPath(a, r, bit) {
    a.n += r[5];
    a.orders += r[6];
    a.cm += r[7];
    a.historical += r[8];
    a.baseCM += r[9];
    a.laterCM += r[10];
    a.gmv += r[11];
    a.totalOrders += r[12];
    a.returned += r[13];
    a.mature += r[14];
    a.rep30 += r[15];
    if (r[1])
        a.kept += r[5];
    if (r[2] & ~bit)
        a.crossSell += r[5];
}
const prodBit = (p) => 1 << (artItems.includes(p) ? 3 : groups.indexOf(p) - 1);
function collectJourney(m, h, f, tag, mask) {
    const total = zeroPath(), channels = pathList(7), products = pathList(5), geo = pathList(5);
    const values = Array.from({ length: 4 }, () => pathList(5)), sources = Array.from({ length: 7 }, () => pathList(7));
    const productMatrix = Array.from({ length: 5 }, () => pathList(7));
    const targets = pathList(6), targetBit = prodBit(f.target);
    for (const [key, , p] of entryKeys(m, h, f)) {
        const bit = prodBit(p);
        for (const r of db.journeys[m + ":" + h][key]) {
            if (!inCohort(r[0], tag, mask))
                continue;
            const d = r[1], flags = r[2], g = r[3], v = r[4];
            const product = !d ? 0 : flags === bit ? 1 : flags & bit ? 2 : flags & (flags - 1) ? 4 : 3;
            const geoId = !d ? 0 : (g & 3) || 4;
            addPath(total, r, bit);
            addPath(channels[d], r, bit);
            addPath(sources[r[0] % 10][d], r, bit);
            addPath(products[product], r, bit);
            addPath(geo[geoId], r, bit);
            addPath(productMatrix[Math.log2(bit)][!d ? 6 : flags & (flags - 1) ? 5 : Math.log2(flags)], r, bit);
            addPath(values[Math.floor(v / 4)][d ? 1 + v % 4 : 0], r, bit);
            const destId = !d ? 0 : bit === targetBit ? (flags & bit ? 5 : 4) : ((flags & bit ? 1 : 0) + (flags & targetBit ? 2 : 0) || 4);
            addPath(targets[destId], r, bit);
        }
    }
    return { total, channels, products, geo, values, sources, targets, productMatrix };
}
const pathCache = new Map();
function journey(m, h, f, tag, mask = 0) {
    const key = [m, h, f.s, f.p, f.c, f.r, f.g, tag, mask, f.target].join("|");
    if (!pathCache.has(key)) {
        if (pathCache.size >= 100)
            pathCache.clear();
        pathCache.set(key, collectJourney(m, h, f, tag, mask));
    }
    return pathCache.get(key);
}
function inCohort(code, tag, mask) {
    const group = code % 10;
    return code < 20 && (tag === 2 || Math.floor(code / 10) === tag) &&
        (mask === 7 ? !!(group & 1) : mask === 0 || mask === group);
}
function financials(rows, filter) {
    const sums = Array(16).fill(0);
    let hasFinance = false;
    for (const row of rows) {
        if (filter ? row[0] === 99 || !filter(row[0]) : row[0] !== 99)
            continue;
        hasFinance = true;
        for (let i = 1; i < 16; i++)
            sums[i] += row[i];
    }
    const [, fu, finOrders, cm, rev, gmv, qty, net, firstCM, firstGMV, firstRev, firstQty, firstNet, directCM, paidCM, currentOrders] = sums;
    return { hasFinance, fu, finOrders, cm, rev, gmv, qty, net, firstCM, firstGMV, firstRev, firstQty, firstNet, directCM, paidCM, currentOrders };
}
const ratio = (a, b) => valid(a) && valid(b) && b !== 0 ? a / b : NaN;
function slice(m, f, tag = 2, mask = 0) {
    const [orders, ledger] = groupRows(id(m, f) + "|" + f.g);
    const sums = Array(35).fill(0);
    let old = 0, fresh = 0, dc = 0, dcorders = 0, firstD = 0, firstP = 0, dcm = 0, unknownCM = 0;
    for (const r of orders) {
        if (!inCohort(r[0], tag, mask))
            continue;
        for (let i = 1; i < 35; i++)
            sums[i] += r[i];
        if (r[0] >= 10)
            fresh += r[1];
        else
            old += r[1];
        if ((r[0] % 10) & 1) {
            dc += r[1];
            dcorders += r[2];
            firstD += r[8];
            firstP += r[1] - r[8] - r[14];
        }
    }
    const whole = tag === 2 && !mask;
    const fin = financials(ledger, whole ? undefined : code => inCohort(code, tag, mask));
    for (const r of ledger) {
        if (whole && (r[0] === 30 || r[0] === 31))
            unknownCM += r[3];
        if (inCohort(r[0], tag, mask) && ((r[0] % 10) & 1))
            dcm += r[3];
    }
    const [, base, unique, repeats, held, converted, dorders, porders] = sums;
    const [dp, pd, dlead, tied, firsts, both, later, bothHere, dHere, pHere] = sums.slice(25);
    return { ...fin, base, unique, repeats, held, converted, dorders, porders, old, fresh, dc, dcorders, firstD, firstP, dcm, unknownCM,
        dp, pd, dlead, tied, firsts, both, later, bothHere, dHere, pHere,
        rep: div(repeats, base), value: div(fin.cm - unknownCM, fin.fu), asp: ratio(fin.gmv, fin.qty), tr: ratio(f.rate === "净收入" ? fin.net : fin.rev, fin.gmv),
        sources: sums.slice(8, 15), origins: sums.slice(15, 20), ages: sums.slice(20, 25) };
}
function read(m, f, tag = 2, mask = 0) {
    const z = slice(m, f, tag, mask);
    const a = tag === 2 && !mask ? demo.visits(m, f) : NaN;
    return { ...z, a, users: z.base, orders: z.unique, cr: div(z.base, a), freq: div(z.unique, z.base) };
}
function audienceFor(f) {
    const direct = f.view === "直客专项";
    const tag = direct ? +f.audience : f.view === "新客专项" ? 1 : +f.tag;
    const mask = direct ? +f.mix : 0;
    const label = direct ? (tag === 2 ? "" : cohortLabels(String(tag)) + " · ") + bucket[mask] : cohortLabels(String(tag));
    return { tag, mask, label, segmented: tag !== 2 || direct };
}
function overview(m, f) {
    const { tag, mask } = audienceFor(f);
    const z = read(m, f, tag, mask);
    return { ...z, share: div(z.base, slice(m, f).base) };
}
const defaultTag = (view) => view === "新客专项" ? "1" : view === "老客专项" ? "0" : "2";
function stats(m, f, tag) {
    const z = read(m, f, tag), cohort = read(m, f), last = read(calendarKey(m) - 1, f, tag);
    const kept = tag === 0 ? cohort.held : tag === 1 ? cohort.converted : cohort.held + cohort.converted;
    return { ...z, kept, prev: last.base, ret: div(kept, last.base), mom: diff(z.users, slice(compareKey(m, 1), f, tag).base), yoy: diff(z.users, slice(compareKey(m, 12), f, tag).base) };
}
function model(m, f) {
    const z = slice(m, f, 1);
    if (!z.base || !z.unique)
        return null;
    const frequency = 1 + 3 * z.rep, gain = z.rev / z.unique, cost = (z.rev - z.cm) / z.unique;
    return { n: z.base, u: z.base, r: z.rev, frequency, gain, cost, net: frequency * (gain - cost) };
}
function dismissKpi(card) {
    const tip = document.getElementById("kpi-tip");
    if (!tip?.dataset.metric || card && card.dataset.metric !== tip.dataset.metric)
        return;
    tip.hidePopover?.();
    delete tip.dataset.metric;
    document.querySelector('.kpi[aria-describedby="kpi-tip"]')?.removeAttribute("aria-describedby");
    document.querySelector(".kpi circle.active")?.classList.remove("active");
}
function Board() {
    const t = useHostTheme();
    const [f, set] = useState(initial);
    const change = (x) => {
        const next = { ...f, notice: "", ...x };
        if (x.view && x.view !== f.view) {
            next.metric = "";
            next.tag = x.tag ?? defaultTag(x.view);
        }
        if (available(next)) {
            set(next);
            return;
        }
        if (x.p && available({ ...next, g: all })) {
            set({ ...next, g: all, notice: "所选品类不含原业务细分，已保留市场和渠道并展开该品类。" });
            return;
        }
        set({ ...next, s: all, p: all, g: all, c: all, r: all, notice: "原筛选在该月或板块没有成交样本，已恢复全部范围。" });
    };
    const options = (k, values) => values.filter(v => available({ ...f, [k]: v }));
    const m = Number(f.m), now = read(m, f), old = stats(m, f, 0), fresh = stats(m, f, 1);
    const { tag: selectedTag, mask, label: segment, segmented } = audienceFor(f);
    const points = new Map();
    function point(j) {
        if (!points.has(j))
            points.set(j, overview(j, f));
        return points.get(j);
    }
    const current = point(m), prev = point(compareKey(m, 1)), yearAgo = point(compareKey(m, 12));
    const accent = t.text.link, muted = t.text.secondary, thin = t.stroke.secondary, ink = t.text.primary;
    const palette = t.chart.sequence, up = palette[2] || accent, down = palette[3] || muted;
    const time = periodLabel(m) + (partial(m) ? ` · 1–${+db.periods[m].slice(-2)} 日` : "");
    const grain = `${name(f.s)} / ${productLabel(f.p)} / ${name(f.g)} · 财务 ${name(f.c)} × 触达渠道 ${name(f.r)}`;
    const scopeLabel = "商品系列";
    const choices = { s: db.sites, p: groups, c: db.channels, r: db.channels, g: scopes };
    const showArt = f.p === "Art" || artItems.includes(f.p);
    const hasProduct = (p) => available({ ...f, p, g: all });
    const productsForComparison = showArt ? [all, ...artItems] : groups;
    const drill = (k, v) => {
        const reset = k === "p" && showArt ? "Art" : all;
        change({ [k]: f[k] === v ? reset : v });
    };
    const scoped = f.g !== all, isNew = f.view === "新客专项", isDirect = f.view === "直客专项";
    const rateName = f.rate === "收入" ? "TR%" : "净 TR%";
    const pick = (label, value, values, onChange, fmt = name) => createNode("div", { className: "field" },
        createNode("small", null, label),
        createNode(Select, { value: value, onChange: onChange, options: values.map(v => ({ value: v, label: fmt(v) })), style: { width: "100%" } }));
    function productPicker() {
        const selected = f.p === "Art" ? "全部文创" : productLabel(f.p);
        const item = (p) => createNode("button", { type: "button", "data-product": p, "aria-pressed": f.p === p, onClick: () => change({ p }) }, p === "Art" ? "全部文创" : name(p));
        function position(e) {
            const picker = e.currentTarget;
            if (!picker.open)
                return;
            const bounds = picker.getBoundingClientRect();
            const below = innerHeight - bounds.bottom, above = bounds.top;
            const flip = below < 380 && above > below;
            picker.classList.toggle("openAbove", flip);
            picker.style.setProperty("--menu-room", Math.max(100, (flip ? above : below) - 14) + "px");
            picker.querySelector(".artBranch")?.toggleAttribute("open", showArt);
            picker.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
        }
        function navigate(e) {
            const picker = e.currentTarget;
            const trigger = picker.querySelector("summary");
            const branch = picker.querySelector(".artBranch");
            if (e.key === "Escape" && picker.open) {
                picker.open = false;
                trigger.focus({ preventScroll: true });
            }
            else if (e.key === "ArrowRight" && branch && e.target === branch.firstElementChild) {
                branch.open = true;
                branch.querySelector("button")?.focus();
            }
            else if (e.key === "ArrowLeft" && branch?.open && branch.contains(e.target)) {
                branch.open = false;
                branch.querySelector("summary")?.focus();
            }
            else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                picker.open = true;
                const items = Array.from(picker.querySelectorAll(".productMenu button,.productMenu summary")).filter(el => el.offsetHeight);
                const i = items.indexOf(e.target);
                const next = e.key === "ArrowDown" ? i + 1 : i <= 0 ? items.length - 1 : i - 1;
                items[next % items.length]?.focus();
            }
            else
                return;
            e.preventDefault();
        }
        return createNode("div", { className: "field" },
            createNode("small", null, isJourney ? "基期入口品类" : "成交品类"),
            createNode("details", { className: "productPicker", onToggle: position, onKeyDown: navigate, onFocusOut: (e) => {
                    const picker = e.currentTarget;
                    if (e.relatedTarget && !picker.contains(e.relatedTarget))
                        picker.open = false;
                } },
                createNode("summary", { "aria-label": "成交品类：" + selected },
                    createNode("span", null, selected)),
                createNode("div", { className: "productMenu" }, groups.filter(hasProduct).map(p => p !== "Art" ? item(p) :
                    createNode("details", { className: "artBranch", open: showArt ? true : undefined },
                        createNode("summary", null, "文创"),
                        createNode("div", { className: "artChildren" },
                            item("Art"),
                            artItems.filter(hasProduct).map(item)))))));
    }
    function tabs(value, values, onClick, fmt = name) {
        return createNode("div", { className: "tabs" }, values.map(v => createNode("button", { key: v, "aria-pressed": v === value, onClick: () => onClick(v) }, fmt(v))));
    }
    function delta(d, pts = false) {
        if (!valid(d))
            return null;
        return createNode("span", { className: "delta", style: { color: d < 0 ? down : d > 0 ? up : muted } },
            sign(d),
            pts ? num(d, 2) + " pp" : pct(d));
    }
    function netChange(d, unit = "人", format = num) {
        const label = !valid(d) ? "—" : d === 0 ? "持平" : `${d > 0 ? "净增" : "净减"} ${format(Math.abs(d))} ${unit}`;
        return createNode("span", { className: "delta", style: { color: d > 0 ? up : d < 0 ? down : muted } }, label);
    }
    const title = (n, h, sub, ctl = null) => createNode("div", { className: "head" },
        createNode("div", null,
            createNode("h2", null,
                createNode("i", null, n),
                h),
            createNode("small", null, sub)),
        ctl);
    const grid = (headers, rows) => rows.length > 0 ? createNode("div", { className: "scroll" },
        createNode("table", null,
            createNode("thead", null,
                createNode("tr", null, headers.map((h, i) => createNode("th", { key: i }, h)))),
            createNode("tbody", null, rows.map((r, i) => createNode("tr", { key: i }, r.map((x, j) => createNode("td", { key: j }, x))))))) : null;
    const strip = (xs) => createNode("div", { className: "strip" }, xs.map(([lab, value, hint], i) => createNode("div", { key: i },
        createNode("small", null, lab),
        createNode("b", null, value),
        createNode("small", null, hint))));
    const meter = (v, color = accent) => createNode("div", { className: "meter" },
        createNode("span", { style: { width: Math.max(0, Math.min(100, 100 * (v || 0))) + "%", background: color } }));
    const monthList = Array.from({ length: m }, (_, i) => 1 + i);
    function trend(label, field, unit) {
        const vals = monthList.map(j => point(j)[field]);
        const v = current[field], rate = ["cr", "tr", "share", "rep"].includes(field), money = field === "cm";
        const format = (n) => rate ? pct(n, 3) : num(n, field === "asp" || field === "freq" ? 2 : 0);
        if (!valid(v) && (field === "a" || field === "cr"))
            return null;
        const hi = Math.max(...vals.filter(valid)), lo = Math.min(...vals.filter(valid)), span = hi - lo || 1;
        const pts = vals.map((y, i) => [4 + i * 124 / Math.max(1, vals.length - 1), 30 - 25 * (y - lo) / span, i]).filter(a => valid(a[1]));
        const line = pts.map(a => a.slice(0, 2).join(",")).join(" ");
        const exact = (n) => !valid(n) ? "—" : (money ? num(n, 2) : format(n)) + unit;
        function changeFrom(value, base) {
            if (!valid(value) || !valid(base))
                return "—";
            if (money && base <= 0)
                return createNode("b", null,
                    sign(value - base) + compact(value - base),
                    "点");
            return delta(diff(value, base, rate), rate) ?? "—";
        }
        function inspect(card, index) {
            const tip = document.getElementById("kpi-tip");
            const j = monthList[index];
            if (tip.dataset.metric === field && tip.dataset.month === String(j))
                return;
            if (tip.dataset.metric !== field)
                dismissKpi();
            card.querySelector("circle.active")?.classList.remove("active");
            card.querySelector(`circle[data-index="${index}"]`)?.classList.add("active");
            const value = vals[index];
            const comparison = (text, lag) => {
                const key = compareKey(j, lag), base = point(key)[field];
                return createNode("div", { className: "tipCompare" },
                    createNode("span", null,
                        text,
                        " ",
                        createNode("small", null, tipPeriod(key))),
                    createNode("span", null, exact(base)),
                    createNode("span", null, changeFrom(value, base)));
            };
            tip.replaceChildren(createNode("div", null,
                createNode("div", { className: "tipHeading" },
                    createNode("b", null, label),
                    createNode("span", null, segment)),
                createNode("div", { className: "tipValue" },
                    createNode("span", null, tipPeriod(j)),
                    createNode("b", null, exact(value))),
                comparison("环比", 1),
                comparison("同比", 12)));
            card.setAttribute("aria-describedby", "kpi-tip");
            if (!tip.dataset.metric)
                tip.showPopover?.();
            tip.dataset.metric = field;
            tip.dataset.month = String(j);
            const rect = card.getBoundingClientRect(), width = tip.offsetWidth, height = tip.offsetHeight;
            const x = rect.left + (rect.width - width) / 2;
            const y = rect.bottom + height + 16 <= innerHeight ? rect.bottom + 8 : rect.top - height - 8;
            tip.style.left = Math.max(8, Math.min(x, innerWidth - width - 8)) + "px";
            tip.style.top = Math.max(8, Math.min(y, innerHeight - height - 8)) + "px";
        }
        function hover(e) {
            const card = e.currentTarget;
            const svg = e.target.closest("svg");
            let index = m - 1;
            if (svg && m > 1) {
                const matrix = svg.getScreenCTM();
                if (matrix) {
                    const x = (e.clientX - matrix.e) / matrix.a;
                    index = Math.max(0, Math.min(m - 1, Math.round((x - 4) * (m - 1) / 124)));
                }
            }
            inspect(card, index);
        }
        function step(e) {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight")
                return;
            e.preventDefault();
            const tip = document.getElementById("kpi-tip");
            const j = tip.dataset.metric === field ? Number(tip.dataset.month) : m;
            inspect(e.currentTarget, Math.min(m - 1, Math.max(0, j - 1 + (e.key === "ArrowLeft" ? -1 : 1))));
        }
        return createNode("div", { className: "kpi " + (field === "users" ? "primary" : ""), "data-metric": field, key: field, tabIndex: 0, role: "group", "aria-label": `${segment} · ${label} · ${time} · ${exact(v)}，左右键切换月份`, onPointerEnter: hover, onPointerMove: hover, onPointerDown: hover, onPointerLeave: (e) => { if (e.pointerType !== "touch")
                dismissKpi(e.currentTarget); }, onFocus: (e) => { const card = e.currentTarget; if (card.matches(":focus-visible"))
                inspect(card, m - 1); }, onBlur: (e) => dismissKpi(e.currentTarget), onKeyDown: step },
            createNode("small", null,
                label,
                " \u00B7 ",
                unit || "%"),
            createNode("strong", null, rate ? pct(v, 2) : field === "asp" || field === "freq" ? format(v) : compact(v)),
            createNode("div", { className: "comparisons" },
                createNode("span", null,
                    "环比 ",
                    changeFrom(v, prev[field])),
                createNode("span", null,
                    "同比 ",
                    changeFrom(v, yearAgo[field]))),
            createNode("svg", { viewBox: "0 0 132 35", width: "100%", height: "35", role: "img", "aria-label": label + "，2041年1月至" + time + "趋势" },
                createNode("polyline", { points: line, fill: "none", stroke: accent, strokeWidth: "1.9", strokeLinejoin: "round" }),
                pts.map(([x, y, i]) => createNode("circle", { key: i, "data-index": i, cx: x, cy: y, r: i === vals.length - 1 ? 3 : 1.8, fill: accent }))));
    }
    const tag = Number(f.tag);
    const dim = f.dim;
    const ranking = (dim === "p" ? productsForComparison : choices[dim]).slice(1).map(v => ({ v, z: stats(m, { ...f, [dim]: v }, tag) })).filter(({ z }) => z.base > 0 || z.hasFinance);
    const sortKey = f.rank;
    ranking.sort((a, b) => (b.z[sortKey] ?? -Infinity) - (a.z[sortKey] ?? -Infinity));
    const peak = Math.max(1, ...ranking.map(r => r.z.users));
    const tagName = (n) => n === "0" ? "老客" : n === "1" ? "新客" : "全部";
    const cohort = stats(m, f, tag), ref = read(m, f, tag);
    const retained = cohort.kept;
    const channelPath = f.path !== "p";
    const axis = f.path;
    const targets = axis === "p" && f.p === "Art" ? artItems.filter(p => available({ ...f, p })) : f[axis] === all ? choices[axis].slice(1) : [f[axis]];
    const origins = choices[axis].slice(1);
    const flow = targets.map(v => read(m, { ...f, [axis]: v }, selectedTag, mask));
    const matrix = origins.map((src, i) => flow.map(z => channelPath ? z.sources[i] : z.origins[i]));
    const biggest = Math.max(1, ...matrix.flat());
    const l = model(m, f);
    const byProduct = f.ltab === "成交品类";
    const lItems = (byProduct ? productsForComparison : db.channels).slice(1).map(v => ({ v, z: model(m, { ...f, [byProduct ? "p" : "c"]: v }) })).filter(r => r.z !== null);
    const full = f.view === "总览", isJourney = f.view === "价值与流向";
    const cycle = monthList.slice(-4);
    const labelsBySort = { users: "成交人数", cm: "CM2", rep: "月内复购率", ret: "M1 留存" };
    const aud = Number(f.audience), mix = Number(f.mix);
    const cross = slice(m, f, aud, 3), directSet = slice(m, f, aud, 7), pool = slice(m, f, aud);
    const target = slice(m, f, aud, mix), previous = slice(compareKey(m, 1), f, aud, mix);
    const newNow = slice(m, f, 1), newPrev = slice(compareKey(m, 1), f, 1);
    const aim = isNew ? newNow : target;
    const price = (z) => [num(z.asp, 2), pct(z.tr, 2), compact(z.cm), num(z.value, 2)];
    const priceTitles = ["ASP / 点", rateName, "CM2 / 点", "人均 CM2 / 点"];
    const extra = (label, v, d) => createNode("span", { title: label },
        num(v),
        meter(div(v, d)));
    const noVisit = !valid(current.a) || !valid(current.cr);
    const cmTitle = segmented ? "客群 CM2" : "财务 CM2";
    const ledger = groupRows(id(m, f) + "|" + f.g)[1];
    const noUid = financials(ledger, code => code === 30);
    const noKey = financials(ledger, code => code === 31);
    const unknown = financials(ledger, code => code === 30 || code === 31);
    const inactive = financials(ledger, code => code === 0);
    const linked = now.finOrders - noUid.finOrders;
    const coverage = div(linked, now.finOrders);
    function reconciliation() {
        const line = (label, z, unassigned = false) => [
            label, num(z.finOrders), unassigned ? "—" : num(z.fu), num(z.gmv, 2), num(z.rev, 2), num(z.net, 2),
            num(z.qty, 4), num(ratio(z.gmv, z.qty), 2), pct(ratio(f.rate === "净收入" ? z.net : z.rev, z.gmv), 2),
            createNode("b", null, num(z.cm, 2))
        ];
        return createNode("details", { className: "reconciliation" },
            createNode("summary", null,
                "财务核对 \u00B7 同筛选全客群　",
                createNode("span", null,
                    "财务主单归因率 ",
                    createNode("b", null, pct(coverage, 2))),
                createNode("span", null,
                    "未归因 CM2 ",
                    createNode("b", null,
                        num(unknown.cm, 2),
                        " 点")),
                createNode("span", null,
                    "财务 CM2 合计 ",
                    createNode("b", null,
                        num(now.cm, 2),
                        " 点"))),
            createNode("p", null,
                time,
                " \u00B7 ",
                grain,
                " \u00B7 不限新老客及交叉身份。以下收入、损益和数量按入账日统计，均含历史订单。"),
            grid(["财务归属", "有号主单 / 单", "归因 UID / 人", "GMV / 点", "收入 / 点", "净收入 / 点", "财务数量", "ASP / 点", rateName, "CM2 / 点"], [
                line("新客", fresh), line("老客", old), line("未归因", unknown, true), line("财务合计", now)
            ]),
            createNode("p", null,
                "有主单号的财务订单 ",
                num(now.finOrders),
                " 单，关联到当月下单 ",
                num(now.currentOrders),
                " 单（",
                pct(div(now.currentOrders, now.finOrders), 2),
                "）， 关联到往月下单 ",
                num(linked - now.currentOrders),
                " 单，合计归因 ",
                num(linked),
                " 单。"),
            createNode("p", null,
                "未归因 CM2：有号但未找到唯一用户 ",
                num(noUid.cm, 2),
                " 点（",
                num(noUid.finOrders),
                " 单），无主单号 ",
                num(noKey.cm, 2),
                " 点。 无号金额计入合计，不进主单归因率；未归因不摊给客群，不计人均。分项四舍五入可能有分币尾差。"),
            createNode("small", null,
                "老客含当月未下单、仅有历史订单入账的 ",
                num(inactive.fu),
                " 人，CM2 ",
                num(inactive.cm, 2),
                " 点；这部分不计入当月 MTU 或直客交叉分组。"));
    }
    function history() {
        const metrics = {
            users: ["成交 MTU", "人", j => point(j).users],
            cross: ["Direct × 付费", "人", j => slice(j, f, selectedTag, 3).base],
            direct: ["直客", "人", j => slice(j, f, selectedTag, 7).base],
            new: ["新客", "人", j => slice(j, f, 1).base],
            old: ["老客", "人", j => slice(j, f, 0).base],
            rep: ["月内复购率", "%", j => point(j).rep],
            ret: ["M1 留存率", "%", j => stats(j, f, selectedTag).ret],
            orders: ["主单量", "单", j => point(j).unique],
            freq: ["人均主单", "单/人", j => point(j).freq],
            gmv: ["财务 GMV", "点", j => point(j).gmv],
            revenue: ["财务收入", "点", j => point(j).rev],
            net: ["财务净收入", "点", j => point(j).net],
            asp: ["ASP", "点", j => point(j).asp],
            tr: [rateName, "%", j => point(j).tr],
            cm: [cmTitle, "点", j => point(j).cm],
            value: ["人均 CM2", "点/人", j => point(j).value],
            crossCM: ["交叉人均 CM2", "点/人", j => slice(j, f, selectedTag, 3).value],
        };
        if (!noVisit) {
            metrics.a = ["模拟 MAU", "人", j => point(j).a];
            metrics.cr = [f.c === all ? "CR" : "成交贡献 / MAU", "%", j => point(j).cr];
        }
        if (segmented) {
            metrics.share = ["成交人数占比", "%", j => point(j).share];
            delete metrics.new;
            delete metrics.old;
        }
        else {
            metrics.unknownCM = ["未归因 CM2", "点", j => point(j).unknownCM];
        }
        if (mask) {
            delete metrics.ret;
            delete metrics.direct;
            delete metrics.cross;
            delete metrics.crossCM;
        }
        const field = f.metric in metrics ? f.metric : "users";
        const [label, unit, get] = metrics[field];
        const rate = unit === "%", fmt = (v) => rate ? pct(v, 2) : num(v, unit.includes("点") || field === "freq" ? 2 : 0);
        const rows = Array.from({ length: db.last }, (_, i) => i + 1).map(j => {
            const v = get(j), y = get(compareKey(j, 12)), p = get(compareKey(j, 1));
            return { j, v, y, p, yoy: diff(v, y, rate), mom: diff(v, p, rate), growth: diff(v, y) };
        });
        const size = f.series === "规模", values = size ? rows.flatMap(r => [r.v, r.y]) : rows.map(r => r.growth);
        const hi = Math.max(0, ...values.filter(valid)), lo = Math.min(0, ...values.filter(valid)), span = hi - lo || 1;
        const pos = (v) => 100 * (hi - v) / span;
        const bar = (v, color) => valid(v) ? createNode("span", { style: { background: color, top: Math.min(pos(v), pos(0)) + "%", height: Math.max(.4, Math.abs(pos(v) - pos(0))) + "%" } }) : null;
        const last = rows[m - 1];
        const changeYoY = rate ? delta(last.yoy, true) ?? "—" : netChange(last.v - last.y, unit, fmt);
        return createNode("section", null,
            title("T", "历月趋势与增速", `${segment} · ${label}（${unit}） · 2041/01 至 ${periodLabel(db.last)} · 点选月份切换报告`, createNode("div", { className: "tools" },
                pick("趋势指标", field, Object.keys(metrics), metric => change({ metric }), v => metrics[v][0]),
                tabs(f.series, ["规模", "同比增速"], series => change({ series })))),
            createNode("div", { className: "timeline" },
                createNode("div", { className: "labelrow" },
                    createNode("div", null,
                        createNode("b", null,
                            periodLabel(m),
                            "　",
                            label,
                            "　",
                            fmt(last.v)),
                        "　环比 ",
                        delta(last.mom, rate) ?? "—",
                        "　",
                        rate ? "同比差 " : "同比",
                        changeYoY,
                        "　同比增速 ",
                        delta(last.growth) ?? "—"),
                    createNode("small", null,
                        size ? createNode("span", null,
                            createNode("b", { style: { color: accent } }, "■ 本期"),
                            "　■ 去年同期") : "同比增速（%） · 正增长 / 负增长",
                        "　",
                        partial(db.last) ? "末月为 MTD" : "")),
                createNode("div", { className: "chart", style: { gridTemplateColumns: `repeat(${rows.length}, minmax(64px, 1fr))` } }, rows.map(({ j, v, y, growth }) => createNode("button", { key: j, className: "periodBar", "aria-pressed": m === j, title: `${periodLabel(j)} · 本期 ${fmt(v)} · 去年同期 ${fmt(y)} · 同比增速 ${pct(growth, 2)}`, onClick: () => change({ m: String(j) }) },
                    createNode("b", null, size ? rate ? pct(v) : Math.abs(v) >= 10000 ? compact(v) : fmt(v) : pct(growth)),
                    createNode("span", { className: "plot" },
                        createNode("span", { className: "zero", style: { top: pos(0) + "%" } }),
                        size ? [bar(y, muted), bar(v, accent)] : bar(growth, growth >= 0 ? up : down)),
                    periodLabel(j).slice(2)))),
                createNode("small", null,
                    partial(db.last) ? `MTD 对比：环比截至 ${db.periods[compareKey(db.last, 1)]}，同比截至 ${db.periods[compareKey(db.last, 12)]}，其余月份按整月。` : "整月对比上月和去年同月。",
                    rate ? "率的差值用 pp，增速按相对变化计算。" : "",
                    "基期非正时不计算增速。"),
                createNode("details", null,
                    createNode("summary", null, "逐月明细 \u00B7 同比基数、变化与增速"),
                    grid(["报告月", label + " / " + unit, "上月同期", "环比", "去年同期", rate ? "同比差 / pp" : "同比变化", "同比增速"], [...rows].reverse().map(({ j, v, p, y, mom, growth }) => [periodLabel(j), fmt(v), fmt(p), delta(mom, rate) ?? "—", fmt(y), rate ? delta((v - y) * 100, true) ?? "—" : netChange(v - y, unit, fmt), delta(growth) ?? "—"])))));
    }
    const orderRows = scopes.slice(1).map(g => ({ g, z: slice(m, { ...f, g }, selectedTag, mask) })).filter(x => x.z.base || x.z.hasFinance);
    function scopeSummary() {
        if (!orderRows.length)
            return null;
        return createNode("div", { className: "scopeRows", "data-module": scopeLabel },
            createNode("div", { className: "labelrow" },
                createNode("b", null,
                    scopeLabel,
                    " \u00B7 ",
                    segment),
                createNode("small", null,
                    "模拟订单 \u00D7 模拟账本 \u00B7 ",
                    time,
                    " \u00B7 点击切换，跨组用户分别计入")),
            grid(["订单范围", "去重人数", segmented ? "占该范围成交" : "新客占比", "月频次", "主单 / 单", "GMV / 点", "财务收入 / 点", ...priceTitles], orderRows.map(({ g, z }) => [
                createNode("button", { className: "link", onClick: () => change({ g: g === f.g ? all : g }) },
                    g === f.g ? "✓ " : "",
                    name(g)),
                num(z.base), pct(segmented ? div(z.base, slice(m, { ...f, g }).base) : div(z.fresh, z.base)), num(div(z.unique, z.base), 2), num(z.unique), compact(z.gmv), compact(z.rev), ...price(z)
            ])));
    }
    function detailTable() {
        const k = f.detail;
        const rows = (k === "p" ? productsForComparison : choices[k]).slice(1).map(v => {
            const filter = { ...f, [k]: v };
            const z = slice(m, filter, isNew ? 1 : aud, isNew ? 0 : mix);
            const total = slice(m, filter, isNew ? 1 : aud);
            return { v, z, total };
        }).filter(({ z }) => z.base > 0 || z.hasFinance).sort((a, b) => b.z.base - a.z.base);
        if (!rows.length)
            return null;
        return createNode("section", null,
            title(isNew ? "N3" : "D3", `${isNew ? "新客下单" : bucket[mix]} · 按${dims[k]}拆分`, `${time} · ${"成交渠道 × 触达渠道"} · 展开对比维度，保留其他筛选 · 点击行名下钻`, tabs(k, ["c", "r", "s", "p", "g"], detail => change({ detail }), x => dims[x])),
            grid([dims[k], "成交人数", ...(isNew ? ["首单 / 单", "后续单 / 单", "月内复购率"] : ["老客占比", "占该组成交", "主单 / 人"]), "GMV / 点", ...priceTitles], rows.map(({ v, z, total }) => [createNode("button", { className: "link", onClick: () => drill(k, v) },
                    f[k] === v ? "✓ " : "",
                    name(v)), extra("按当月下单归属", z.base, rows[0].z.base), ...(isNew ? [num(z.firsts), num(z.unique - z.firsts), pct(z.rep)] : [pct(div(z.old, z.base)), pct(div(z.base, total.base)), num(div(z.unique, z.base), 2)]), compact(z.gmv), ...price(z)])));
    }
    function originsTable(z, last) {
        const isChannel = f.acq === "渠道";
        const values = isChannel ? z.sources : z.origins, before = isChannel ? last.sources : last.origins;
        return createNode("div", null,
            createNode("div", { className: "labelrow" },
                createNode("b", null,
                    "首单来源 \u00B7 ",
                    isNew ? "新客" : bucket[mix]),
                tabs(f.acq, ["渠道", "品类"], acq => change({ acq }))),
            createNode("small", null,
                time,
                " \u00B7 首单",
                isChannel ? "成交渠道" : "品类",
                "，按当前成交范围圈人"),
            grid(["首单" + f.acq, "人数", "占比", "环比"], (isChannel ? db.channels : groups).slice(1).map((v, i) => ({ v, i, n: values[i] })).filter(r => r.n).sort((a, b) => b.n - a.n).map(({ v, i, n }) => [name(v), num(n), createNode("div", null,
                    pct(div(n, z.base)),
                    meter(div(n, z.base))), delta(diff(n, before[i])) ?? "—"])));
    }
    const moneyChange = (v) => createNode("b", { style: { color: v > 0 ? up : v < 0 ? down : muted } }, sign(v) + num(v, 2));
    function drivers() {
        const prior = compareKey(m, f.bridge === "环比" ? 1 : 12);
        const base = slice(prior, f);
        const parts = [["新客", fresh, slice(prior, f, 1)], ["老客", old, slice(prior, f, 0)]];
        const levels = dim === "p" ? productsForComparison : choices[dim];
        const changes = levels.slice(1).map(v => {
            const filter = { ...f, [dim]: v }, a = slice(m, filter, tag), b = slice(prior, filter, tag);
            return { v, a, b, cm: a.cm - b.cm, n: a.base - b.base };
        }).filter(({ a, b }) => a.base || a.hasFinance || b.base || b.hasFinance).sort((a, b) => Math.abs(b.cm) - Math.abs(a.cm));
        const peak = Math.max(...changes.map(x => Math.abs(x.cm)), 1);
        return createNode("section", null,
            title("02", "新老客增长与利润贡献", `${time} 对比 ${tipPeriod(prior)} · 全客群拆分 · 点击身份进入专项`, tabs(f.bridge, ["环比", "同比"], bridge => change({ bridge }))),
            grid(["归属", "MTU / 人", "人数净变动", "订单 / 单", "月频次", "财务收入 / 点", "CM2 / 点", "CM2 变动 / 点"], [
                ...parts.map(([label, a, b]) => [createNode("button", { className: "link", onClick: () => change({ view: label + "专项" }) },
                        label,
                        " \u00B7 ",
                        pct(div(a.base, now.base)),
                        " ↗"), num(a.base), netChange(a.base - b.base), num(a.unique), num(a.freq, 2), compact(a.rev), compact(a.cm), moneyChange(a.cm - b.cm)]),
                ["未归因", "—", "—", "—", "—", compact(unknown.rev), compact(now.unknownCM), moneyChange(now.unknownCM - base.unknownCM)],
                [createNode("b", null, "合计"), num(now.base), netChange(now.base - base.base), num(now.unique), num(now.freq, 2), compact(now.rev), compact(now.cm), moneyChange(now.cm - base.cm)]
            ]),
            createNode("p", null,
                "直客与新老客重叠，不重复计入增长；老客含仅有往期订单入账的 CM2 ",
                compact(inactive.cm),
                " 点。"),
            title("03", "分维度增长贡献", `${segment} · 按 CM2 变动绝对值排序 · 展开${dims[dim]}，跨组人数不相加`, tabs(dim, ["s", "p", "c", "r", "g"], dim => change({ dim }), v => dims[v])),
            grid([dims[dim], "MTU / 人", "人数净变动", "CM2 / 点", f.bridge + "变动 / 点", "影响方向", "ASP / 点", rateName], changes.map(({ v, a, n, cm }) => [
                createNode("button", { className: "link", onClick: () => drill(dim, v) }, name(v)),
                num(a.base), netChange(n), compact(a.cm), moneyChange(cm),
                createNode("div", { className: "balance" },
                    createNode("span", { style: { left: cm < 0 ? 50 + cm * 50 / peak + "%" : "50%", width: Math.abs(cm) * 50 / peak + "%", background: cm < 0 ? down : up } })),
                num(a.asp, 2), pct(a.tr, 2)
            ])),
            scopeSummary());
    }
    function ageSources() {
        const global = [f.s, f.p, f.c, f.r, f.g].every(x => x === all);
        const parts = (j) => {
            const z = slice(j, f, 0);
            return [z.converted, z.held, z.base - z.converted - z.held];
        };
        const a = parts(m), b = parts(compareKey(m, 1)), y = parts(compareKey(m, 12));
        return createNode("section", null,
            title("R1", "老客增长来源", `${time} · 本月老客 ${num(old.base)} 人 · 上月按整月判断身份`),
            grid(["本月老客来源", "人数", "占老客", "环比净变动", "同比净变动"], ["上月新客转老", "上月老客续购", global ? "上月未购后回流" : "上月同范围未购 · 含转入"].map((v, i) => [
                v, num(a[i]),
                createNode("div", null,
                    pct(div(a[i], old.base)),
                    meter(div(a[i], old.base))),
                netChange(a[i] - b[i]), netChange(a[i] - y[i])
            ])),
            createNode("p", null,
                "同范围未留存不等于平台流失。仅历史订单入账的老客 ",
                num(inactive.fu),
                " 人、CM2 ",
                compact(inactive.cm),
                " 点，不计入本月 MTU。"));
    }
    function retentionPanel(n) {
        const rows = windows.map(h => ({ h, z: journey(m, h, f, n).total })).filter(({ z }) => z.n);
        if (!rows.length)
            return null;
        return createNode("section", null,
            title(isNew ? "N4" : "R3", `${tagName(String(n))}跨月复购`, `${time} · 按基期月首笔主单筛选，跟踪全平台复购 · 各行基期不同`),
            grid(["观察节点", "基期月份", "基期人数", "观察月成交", "观察月复购率", "累计复购率", ...(n === 1 ? ["满 30 天人数", "30 天复购率"] : []), "观察月 CM2 / 点"], rows.map(({ h, z }) => [
                "M" + h, periodLabel(m - h), num(z.n), num(z.kept), pct(div(z.kept, z.n), 2), pct(div(z.returned, z.n), 2),
                ...(n === 1 ? [num(z.mature), pct(div(z.rep30, z.mature), 2)] : []), compact(z.cm)
            ])),
            createNode("div", { className: "labelrow" },
                createNode("small", null,
                    "累计复购率统计基期次月至截止日有成交的用户占比，观察月复购率仅看当月。",
                    n === 1 ? "30 天复购含同日第二主单，仅统计已满 30 天者。" : ""),
                createNode("button", { className: "link", onClick: () => change({ view: "价值与流向", tag: String(n), origin: "0", lag: "1" }) },
                    "追踪上月",
                    tagName(String(n)),
                    " →")));
    }
    function newPanel() {
        const z = newNow;
        const orderValues = (title, n, u, gmv, r, qty, cm) => [title, num(u), num(n), pct(div(n, z.unique)), compact(gmv), num(ratio(gmv, qty), 2), pct(ratio(r, gmv), 2), compact(cm)];
        const r = f.rate === "收入" ? z.rev : z.net, fr = f.rate === "收入" ? z.firstRev : z.firstNet;
        return createNode("section", null,
            title("N1", "新客来源与首月消费", `${time} · 当月平台首单 UID · 按当月成交圈人 · ${grain}`),
            strip([["新客 / 人", num(z.base), `占回算 MTU ${pct(div(z.base, now.base))}`],
                ["首月复购率", pct(z.rep, 2), `当前范围 ≥ 2 单 ${num(z.repeats)} 人`],
                ["上月新客 M1 留存", pct(fresh.ret, 2), `${num(fresh.kept)} / ${num(fresh.prev)} 人`],
                ["新客人均 CM2 / 点", num(z.value, 2), `归因 ${num(z.fu)} 人 · ${compact(z.cm)} 点`]]),
            createNode("div", { className: "break" },
                originsTable(z, newPrev),
                createNode("div", null,
                    createNode("b", null, "新客购买频次与价值"),
                    createNode("small", null, "模拟订单 \u00D7 模拟账本 \u00B7 首单月表现"),
                    grid(["首单月", "新客 / 人", "主单 / 人", "复购率", "人均 CM2 / 点"], cycle.map(j => { const a = slice(j, f, 1); return [periodLabel(j), num(a.base), num(div(a.unique, a.base), 2), pct(a.rep), num(a.value, 2)]; })),
                    createNode("div", { className: "note" }, "当月新客中的 Direct 与付费交叉用户"),
                    createNode("div", { className: "labelrow" },
                        createNode("b", { className: "num" },
                            num(slice(m, f, 1, 3).base),
                            " 人 \u00B7 ",
                            pct(div(slice(m, f, 1, 3).base, z.base))),
                        createNode("button", { onClick: () => change({ view: "直客专项", audience: "1", mix: "3" }) }, "查看新客交叉 →")))),
            title("N2", "首单与后续订单", `${time} · 人数与主单按下单日，金额按财务入账日及品类 · 人数可交叉，金额可相加`),
            grid(["阶段", "买家 / 人", "主单 / 单", "单量占比", "GMV / 点", "ASP / 点", rateName, "CM2 / 点"], [
                orderValues("平台首单", z.firsts, z.base - z.later + z.both, z.firstGMV, fr, z.firstQty, z.firstCM),
                orderValues("首月后续单", z.unique - z.firsts, z.later, z.gmv - z.firstGMV, r - fr, z.qty - z.firstQty, z.cm - z.firstCM)
            ]),
            createNode("details", null,
                createNode("summary", null, "新客首单来源 \u00D7 本月成交 \u00B7 列内构成"),
                sourceMatrix()),
            scopeSummary(),
            detailTable(),
            retentionPanel(1));
    }
    function directPanel() {
        const x = cross;
        const selected = f.c !== all || f.r !== all;
        const broad = { ...f, c: all, r: all };
        const crossAll = slice(m, broad, aud, 3), dcAll = slice(m, broad, aud, 7);
        const groups = [3, 1, 2, 5, 6, 4].map(j => ({ j, z: slice(m, f, aud, j) })).filter(r => r.z.base > 0 || r.z.hasFinance);
        const metrics = groups.map(({ j, z }) => [createNode("span", { className: j === 3 ? "num" : "" }, bucket[j]), num(z.base), pct(div(z.base, pool.base)), pct(div(z.old, z.base)), num(div(z.unique, z.base), 2), num(z.dorders), num(z.porders), compact(z.gmv), ...price(z)]);
        const z = target;
        const ageTitles = ["90 天内", "91–360 天", "361–720 天", "721–1080 天", "1080 天以上 / 未知"];
        const direction = [["Direct → 付费", x.dp], ["付费 → Direct", x.pd], ["同时或未知", x.base - x.dp - x.pd]];
        return createNode("section", null,
            title("D1", "Direct × 付费交叉", `${time} · 先按当月至截止日的成交渠道分人，再看筛选范围内的订单与价值`, tabs(f.audience, ["2", "1", "0"], audience => change({ audience }), cohortLabels)),
            createNode("div", { className: "labelrow" },
                createNode("b", null,
                    "交叉占选中范围付费客 ",
                    pct(div(x.base, groups.filter(a => a.j & 2).reduce((n, a) => n + a.z.base, 0)), 2),
                    "　\u00B7　占选中范围直客 ",
                    pct(div(x.base, directSet.base), 2)),
                createNode("button", { className: "link", onClick: () => change({ view: "价值与流向", tag: f.audience, origin: "3", lag: "1" }) }, "上月交叉用户流向 →")),
            x.base > 0 && createNode("div", { className: "spot" },
                createNode("div", null,
                    createNode("small", null, "交叉用户 / 人"),
                    createNode("strong", null, num(x.base)),
                    createNode("small", null,
                        "占当前成交 ",
                        pct(div(x.base, pool.base), 2),
                        " \u00B7 占",
                        selected ? "同范围全渠道" : "",
                        "直客 ",
                        pct(div(x.base, dcAll.base), 2))),
                createNode("div", null,
                    createNode("small", null, "交叉用户的月内首次下单顺序 \u00B7 人数占比"),
                    createNode("div", { className: "pathbar" }, direction.map(([lab, v], i) => createNode("span", { key: lab, title: `${lab} · ${num(v)} 人`, style: { width: pct(div(v, x.base), 5), background: [accent, muted, thin][i] } }))),
                    createNode("div", { className: "labelrow" }, direction.filter(a => a[1]).map(([lab, v], i) => createNode("small", { key: lab, style: { color: i === 0 ? accent : muted } },
                        lab,
                        "　",
                        num(v),
                        " \u00B7 ",
                        pct(div(v, x.base)))))),
                createNode("div", null,
                    createNode("small", null, "交叉用户 CM2 / 点"),
                    createNode("strong", null, compact(x.cm)),
                    createNode("small", null,
                        "人均 ",
                        num(x.value, 2),
                        " 点 \u00B7 归因 ",
                        num(x.fu),
                        " 人"))),
            strip([["月内有 Direct 单 / 人", num(directSet.base), `当前成交用户占比 ${pct(div(directSet.base, pool.base))}`],
                ["直客当前范围频次¹", num(div(directSet.unique, directSet.base), 2), selected ? `主单 ${num(directSet.unique)} 单` : `其中 Direct ${num(div(directSet.dorders, directSet.base), 2)} 次`],
                selected ? ["直客贡献单量占比", pct(div(directSet.unique, pool.unique)), `${num(directSet.unique)} / ${num(pool.unique)} 单`] : ["直客 Direct 单占比", pct(div(directSet.dorders, directSet.unique)), `${num(directSet.dorders)} / ${num(directSet.unique)} 单`],
                selected ? ["该渠道覆盖交叉人群", pct(div(x.base, crossAll.base)), `同范围全渠道交叉 ${num(crossAll.base)} 人`] : ["交叉人群 · Direct 单占比", pct(div(x.dorders, x.unique)), `Direct ${num(x.dorders)} · 付费 ${num(x.porders)} 单`]]),
            createNode("div", { className: x.base ? "cross" : "" }, grid(["互斥人群", "人数", "占成交", "老客占比", "单 / 人", "Direct 单", "付费单", "GMV / 点", ...priceTitles], metrics)),
            createNode("p", null, "\u00B9 频次按本月下单，金额取该客群在当前范围内本月入账的损益，含历史订单；当月未下单和未归因损益不计入互斥人群。"),
            x.base > 0 && !selected && createNode("div", { className: "labelrow" },
                createNode("small", null, "本范围内同时下过 Direct 和付费主单"),
                createNode("b", null,
                    num(x.bothHere),
                    " 人　/　占交叉 ",
                    pct(div(x.bothHere, x.base)))),
            x.base > 0 && createNode("div", { className: "break" },
                createNode("div", null,
                    createNode("b", null, "交叉用户 \u00B7 月度变化"),
                    createNode("small", null, "模拟订单 \u00D7 模拟账本 \u00B7 当月两类渠道均有订单"),
                    grid(["月份", "交叉人数", "占当前成交", selected ? "交叉单量占比" : "Direct 单占比", "人均 CM2 / 点"], cycle.map(j => { const a = slice(j, f, aud, 3), b = slice(j, f, aud); return [periodLabel(j), num(a.base), pct(div(a.base, b.base)), pct(selected ? div(a.unique, b.unique) : div(a.dorders, a.unique)), num(a.value, 2)]; }))),
                createNode("div", null,
                    createNode("b", null, "交叉用户 \u00B7 频次偏好与利润"),
                    createNode("small", null,
                        "月内 Direct 与付费单数对比 \u00B7 ",
                        time,
                        "筛选内交叉用户"),
                    grid(["月内偏好", "人数", "占交叉"], ["Direct 更多", "两者相同", "付费更多"].map((v, i) => { const u = [x.dlead, x.tied, x.base - x.dlead - x.tied][i]; return [v, num(u), pct(div(u, x.base))]; })),
                    createNode("p", null,
                        "同范围全渠道交叉 \u00B7 Direct 单 CM2 ",
                        compact(crossAll.directCM),
                        " 点　/　付费单 CM2 ",
                        compact(crossAll.paidCM),
                        " 点"))),
            createNode("div", { className: "head branch" },
                createNode("div", null,
                    createNode("h2", null,
                        createNode("i", null, "D2"),
                        "客群来源与贡献"),
                    createNode("small", null,
                        time,
                        " \u00B7 ",
                        bucket[mix],
                        " \u00B7 ",
                        cohortLabels(f.audience))),
                tabs(f.mix, ["3", "7", "1", "2"], mix => change({ mix }), v => bucket[+v])),
            z.base > 0 ? createNode("div", { className: "break" },
                originsTable(z, previous),
                createNode("div", null,
                    createNode("b", null, "首单客龄分布"),
                    createNode("small", null,
                        "按首单距月初天数分组 \u00B7 含当月新客 ",
                        num(z.fresh),
                        " 人"),
                    grid(["首单客龄", "人数", "占比"], ageTitles.map((v, i) => [v, num(z.ages[i]), createNode("div", null,
                            pct(div(z.ages[i], z.base)),
                            meter(div(z.ages[i], z.base)))]).filter((_, i) => z.ages[i])))) : createNode("p", null,
                "当前筛选未覆盖所选客群。",
                createNode("button", { onClick: () => change({ c: all, r: all, mix: "7", audience: "2" }) }, "查看全渠道直客")),
            scopeSummary(),
            detailTable(),
            createNode("details", null,
                createNode("summary", null, "本月买家首单来源 \u00B7 不是跨月迁移率"),
                sourceMatrix()));
    }
    function sourceMatrix() {
        return createNode("div", { className: "flow" },
            createNode("div", { className: "labelrow" },
                createNode("small", null,
                    time,
                    " \u00B7 ",
                    segment,
                    " \u00B7 首单",
                    channelPath ? "成交渠道" : "品类",
                    " → 当月",
                    dims[axis],
                    " \u00B7 列内去重，用户可跨列成交"),
                createNode("div", { className: "tools" },
                    tabs(f.path, ["c", "r", "p"], path => change({ path }), v => dims[v]),
                    tabs(f.mode, ["人数", "列占比"], mode => change({ mode })))),
            grid(["首单 ↓ / 成交 →", ...targets.map(name)], matrix.map((row, i) => [name(origins[i]), ...row.map((v, j) => {
                    const r = div(v, flow[j].base), byN = f.mode === "人数";
                    return createNode("span", { className: "heat", style: { background: `color-mix(in srgb,${accent} ${Math.round(32 * Math.sqrt((byN ? v / biggest : r) || 0))}%,transparent)` } }, byN ? num(v) : pct(r));
                })])));
    }
    function journeyPanel() {
        const h = +f.lag, base = m - h, origin = +f.origin;
        const z = journey(m, h, f, tag, origin), a = z.total;
        const channelOrder = [1, 3, 2, 5, 6, 4, 0];
        const chan = (i) => i === 0 ? "未复购" : bucket[i];
        const tier = ["无归因入账", "≤ 0 点", "0–100 点（不含两端）", "≥ 100 点"];
        const rate = (r) => pct(div(r.n, a.n), 2);
        const paths = (items) => {
            const fills = [accent, palette[2], palette[3], muted, palette[1], ink, thin];
            return createNode("div", null,
                createNode("div", { className: "pathbar" }, items.map(([label, r], i) => createNode("span", { key: label, title: `${label} · ${num(r.n)} 人 · ${rate(r)}`, style: { width: pct(div(r.n, a.n), 6), background: fills[i] } }))),
                grid(["观察月去向", "人数", "占基期", "主单 / 人", "本月 CM2 / 点", "其中历史单 / 点", "本月人均 CM2 / 点"], items.map(([label, r], i) => [
                    createNode("span", null,
                        createNode("span", { style: { color: fills[i] } }, "■　"),
                        label),
                    num(r.n), rate(r), num(div(r.orders, r.n), 2), num(r.cm, 2), num(r.historical, 2), num(div(r.cm, r.n), 2)
                ])));
        };
        const heat = (r, n) => {
            const share = div(r.n, n);
            return createNode("span", { className: "heat", title: `${num(r.n)} 人 · ${pct(share, 2)} · CM2 ${num(r.cm, 2)} 点`, style: { background: `color-mix(in srgb,${accent} ${Math.round(38 * Math.sqrt(share || 0))}%,transparent)` } }, f.journeyMode === "人数" ? num(r.n) : f.journeyMode === "CM2 / 点" ? compact(r.cm) : pct(share, 2));
        };
        function matrixGrid(rows, heads) {
            return createNode("div", { className: "flow" }, grid(["基期 ↓ / 观察月 →", "基期人数", ...heads], rows.filter(([, row]) => row.some(r => r.n)).map(([label, row]) => {
                const n = row.reduce((sum, r) => sum + r.n, 0);
                return [label, num(n), ...row.map(r => heat(r, n))];
            })));
        }
        const mode = tabs(f.journeyMode, ["行占比", "人数", "CM2 / 点"], journeyMode => change({ journeyMode }));
        const availableNodes = windows.filter(i => base + i >= 1 && base + i <= db.last);
        const horizon = availableNodes.filter(i => i <= h);
        const entry = origin ? bucket[origin] : "全部渠道组合";
        const targetName = name(f.target);
        return createNode("div", { className: "journey" },
            createNode("section", null,
                title("V1", "基期客群复购与价值", `基期 ${periodLabel(base)} 整月 → 观察月 ${time} · ${grain}`),
                createNode("div", { className: "tools journeyFilters" },
                    pick("观察节点", f.lag, windows.map(String), lag => change({ lag }), v => `M${v} · 基期 ${periodLabel(m - Number(v))}`),
                    pick("基期渠道组合", f.origin, ["0", "3", "1", "2", "7", "5", "6", "4"], origin => change({ origin }), v => v === "0" ? "全部渠道组合" : bucket[+v]),
                    tabs(f.tag, ["2", "1", "0"], tag => change({ tag }), cohortLabels)),
                createNode("p", null,
                    "顶部条件只筛基期月首笔主单；渠道组合按基期全月判定，随后看全平台。",
                    partial(m) ? "观察月未结束，去向随每日成交变化。" : ""),
                a.n > 0 ? strip([
                    ["基期用户 / 人", num(a.n), `${entry} · ${cohortLabels(f.tag)}`],
                    [`M${h} 平台复购率`, pct(div(a.kept, a.n), 2), `观察月成交 ${num(a.kept)} 人`],
                    ["观察月纯 Direct 率", rate(z.channels[1]), `${num(z.channels[1].n)} 人`],
                    ["跨品类购买率", pct(div(a.crossSell, a.n), 2), "购买过基期入口以外的一级品类"],
                    ["观察月 CM2 / 点", compact(a.cm), `含历史单 ${compact(a.historical)} 点`],
                    ["基期人均累计 CM2 / 点", num(div(a.baseCM + a.laterCM, a.n), 2), "基期至观察月 · 含未购者"]
                ]) : createNode("div", { className: "notes" },
                    "所选基期首笔范围没有",
                    entry,
                    " \u00B7 ",
                    cohortLabels(f.tag),
                    "用户。 ",
                    createNode("button", { onClick: () => change({ origin: "0", tag: "2" }) }, "查看该范围全部基期用户"))),
            a.n > 0 && createNode("div", null,
                createNode("section", null,
                    title("V2", "渠道迁移", `${entry} · 去向互斥，含观察月未购用户 · 本月交叉含同时使用其他渠道的人`),
                    paths(channelOrder.map(i => [chan(i), z.channels[i]])),
                    createNode("div", { className: "head branch" },
                        createNode("b", null, "基期渠道组合 → 观察月渠道组合"),
                        mode),
                    matrixGrid(channelOrder.slice(0, -1).map(i => [chan(i), channelOrder.map(j => z.sources[i][j])]), channelOrder.map(chan)),
                    createNode("small", null, "每行分母为该基期组合全部用户，行占比合计 100%（显示有舍入）。色深表示人数占比。")),
                createNode("section", null,
                    title("V3", "品类留存与迁移", "按基期首笔一级品类区分原线复购、跨线加购与换线；金额为去向人群全平台入账。"),
                    paths(["仅原品类", "原品类＋其他", "仅其他单一品类", "仅其他多条品类", "未复购"].map((v, i) => [v, z.products[[1, 2, 3, 4, 0][i]]])),
                    createNode("div", { className: "head branch" },
                        createNode("b", null, "入口品类 → 观察月购买组合"),
                        tabs(f.journeyMode, ["行占比", "人数", "CM2 / 点"], journeyMode => change({ journeyMode }))),
                    matrixGrid(groups.slice(1).map((p, i) => [name(p), z.productMatrix[i]]), [...groups.slice(1).map(p => "仅" + name(p)), "多品类", "未复购"]),
                    createNode("div", { className: "head branch" },
                        createNode("div", null,
                            createNode("b", null,
                                "目标品类承接 \u00B7 ",
                                targetName),
                            createNode("small", null,
                                "基期入口不是",
                                targetName,
                                "，本月购买",
                                targetName,
                                "：",
                                num(z.targets[2].n + z.targets[3].n),
                                " 人 \u00B7 占全部基期 ",
                                pct(div(z.targets[2].n + z.targets[3].n, a.n), 2))),
                        tabs(f.target, groups.slice(1), target => change({ target }), name)),
                    grid(["购买组合", "人数", "占基期", "全平台 CM2 / 点"], ["同时买入口与目标", "买目标未买入口", "入口即目标且继续买"].map((v, i) => {
                        const r = z.targets[[3, 2, 5][i]];
                        return [v, num(r.n), rate(r), num(r.cm, 2)];
                    })),
                    createNode("details", null,
                        createNode("summary", null, "标准款与限定款购买结构 \u00B7 按基期业务细分筛选入口"),
                        paths(["有标准款无限定款", "有限定款无标准款", "标准款及限定款", "仅未分类", "未复购"].map((v, i) => [v, z.geo[[1, 2, 3, 4, 0][i]]])))),
                createNode("section", null,
                    title("V4", "用户价值分层变化", "基期月 CM2 → 观察月 CM2 · 100 点是观察分界，非考核标准；未购者优先单列。", tabs(f.journeyMode, ["行占比", "人数", "CM2 / 点"], journeyMode => change({ journeyMode }))),
                    matrixGrid(tier.map((v, i) => [v, z.values[i]]), ["未复购", ...tier]),
                    createNode("p", null,
                        "未归因损益不分摊。观察月未复购不等于永久流失，也可能有往期订单入账。",
                        partial(m) ? "本月累计金额暂不与完整月作升降判断。" : "")),
                createNode("section", null,
                    title("V5", "客群累计贡献", `固定 ${periodLabel(base)} 的 ${num(a.n)} 人 · 切换下列节点锁定基期 · 累计含基期，不含 LTV 推演`, availableNodes.length > 1 ? tabs(f.lag, availableNodes.map(String), lag => change({ lag, m: String(base + Number(lag)) }), v => `M${v} · ${periodLabel(base + Number(v))}`) : null),
                    grid(["节点", "截至", "累计复购率", "观察月复购率", "累计主单 / 人", "累计 GMV / 点", "累计 CM2 / 点", "累计 CM2 / 基期人"], [
                        ["M0", db.periods[base], "—", "—", "—", "—", num(a.baseCM, 2), num(div(a.baseCM, a.n), 2)],
                        ...horizon.map(i => {
                            const r = journey(base + i, i, f, tag, origin).total;
                            return ["M" + i, db.periods[base + i], pct(div(r.returned, r.n), 2), pct(div(r.kept, r.n), 2), num(div(r.totalOrders, r.n), 2), compact(r.gmv), num(r.baseCM + r.laterCM, 2), num(div(r.baseCM + r.laterCM, r.n), 2)];
                        })
                    ]),
                    createNode("small", null, "累计复购率从基期次月起算。累计 CM2 按入账月追踪归因用户，含历史单，不等同于获客回本或渠道增量收益。"))));
    }
    const explain = createNode("div", { className: "notes" },
        createNode("b", null, "纯模拟数据 \u00B7 虚构零售场景"),
        createNode("p", null, "所有市场、用户、订单和金额均由浏览器中的固定种子生成。金额是虚拟计价单位。"),
        createNode("p", null, "成交用户按人去重。月内复购指在所选范围购买至少两次；M1 留存锁定上月人群。"),
        createNode("p", null, "渠道按整月分组，迁移按基期月首笔购买筛人，之后追踪所有品类，未复购用户保留在分母内。"),
        createNode("p", null, "模拟贡献 CM2 = 收入 − 虚构的履约和推广支出。LTV 为教学假设，不用于预测。"));
    return createNode("main", { className: "dashboard" },
        createNode("style", null, `
    .dashboard{--a:${accent};--m:${muted};--line:${thin};--surf:${t.bg.elevated};--wash:${t.fill.quaternary};--ink:${ink};background:${t.bg.editor};color:var(--ink);font:13px/1.55 system-ui,"Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;max-width:1470px;margin:auto;padding:16px 2.5% 36px;container-type:inline-size}
    .dashboard *{box-sizing:border-box}.dashboard h1,.dashboard h2,.dashboard p{margin:0}
    .dashboard h1{font-size:23px;letter-spacing:.5px}.dashboard h2{font-size:17px}.dashboard i{font:600 11px system-ui;color:var(--a);margin-right:10px;letter-spacing:1px}
    .dashboard .head,.dashboard .tools,.dashboard .comparisons{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
    .dashboard .tools{justify-content:flex-start}.dashboard small,.dashboard p{display:block;color:var(--m);font-size:12px}.dashboard p{margin:8px 0}
    .dashboard button,.dashboard select{border:1px solid var(--line);background:var(--surf);color:var(--ink);font:inherit;cursor:pointer;padding:5px 10px;border-radius:6px}
    .dashboard button:hover,.dashboard button:focus-visible,.dashboard .link{color:var(--a);border-color:var(--a)}
    .dashboard .tabs{display:inline-flex;flex-wrap:wrap;padding:3px;background:var(--wash);border-radius:8px;gap:2px}
    .dashboard .tabs button{padding:4px 9px;font-size:12px;color:var(--m);border:1px solid transparent;background:none}
    .dashboard .tabs button[aria-pressed=true]{background:var(--surf);color:var(--a);border-color:var(--line);font-weight:600}
    .dashboard .filters{display:grid;grid-template-columns:repeat(6,minmax(0,1fr)) auto;align-items:end;gap:10px;padding:13px 0 14px;position:sticky;top:0;z-index:5;background:${t.bg.editor};border-bottom:1px solid var(--line)}
    .dashboard .field{min-width:0}.dashboard .field small{margin-bottom:4px}.dashboard select{min-width:0;text-overflow:ellipsis;height:32px}
    .dashboard section{margin-top:23px}.dashboard .head{margin-bottom:12px}.dashboard .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:9px}
    .dashboard .spot{background:color-mix(in srgb,var(--a) 7%,var(--surf));padding:16px;border-radius:10px;display:grid;grid-template-columns:1fr 2fr 1fr;gap:20px;align-items:center}
    .dashboard .spot strong{color:var(--a)}.dashboard .pathbar{display:flex;height:12px;border-radius:4px;overflow:hidden;margin:10px 0 7px}
    .dashboard .journeyFilters{justify-content:flex-start;align-items:flex-end;gap:16px}
    .dashboard .journey .pathbar{height:18px;gap:1px;background:var(--wash)}
    .dashboard .journey .strip{grid-template-columns:repeat(auto-fit,minmax(165px,1fr))}
    .dashboard .journey .strip>div:first-child{color:var(--a)}
    .dashboard .scopeRows,.dashboard .branch,.dashboard .break{margin-top:18px}.dashboard .break{margin-bottom:18px}
    .dashboard .field small{white-space:nowrap}.dashboard .cross tbody tr:first-child td{background:color-mix(in srgb,var(--a) 7%,var(--surf));font-weight:600}
    .dashboard .kpi,.dashboard .notes{background:var(--surf);border:1px solid var(--line);border-radius:11px;padding:13px}
    .dashboard .kpi.primary{background:color-mix(in srgb,var(--a) 7%,var(--surf))}.dashboard .primary strong{color:var(--a)}
    .dashboard .kpi[aria-describedby],.dashboard .kpi:focus-visible{border-color:var(--a)}
    .dashboard .kpi svg{cursor:crosshair;overflow:visible}
    .dashboard .kpi circle.active{r:4px;stroke:var(--surf);stroke-width:1.5px}
    .dashboard #kpi-tip{position:fixed;inset:auto;margin:0;width:min(360px,calc(100vw - 16px));padding:12px 15px;pointer-events:none;z-index:20;background:var(--surf);border:1px solid var(--line);border-radius:11px;box-shadow:0 6px 22px #17263b20;color:var(--ink);font-size:12px;font-variant-numeric:tabular-nums}
    .dashboard #kpi-tip:not([data-metric]){display:none}
    .dashboard .tipHeading,.dashboard .tipValue{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;color:var(--m)}
    .dashboard .tipHeading b{font-size:14px;color:var(--ink)}.dashboard .tipValue{margin:4px 0 8px}
    .dashboard .tipValue b{font-size:18px;color:var(--a)}
    .dashboard .tipCompare{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;text-align:right;padding-top:6px;margin-top:6px;border-top:1px solid var(--line)}
    .dashboard .tipCompare>span:first-child{text-align:left}.dashboard .tipCompare small{font-size:11px}
    .dashboard .tipCompare>span:last-child{min-width:62px}
    @media(max-width:360px){.dashboard .tipCompare{grid-template-columns:auto 1fr;gap:0 6px}.dashboard .tipCompare>span:first-child{grid-row:span 2}}
    .dashboard strong{display:block;font-size:clamp(18px,2.15cqw,24px);letter-spacing:-.5px;font-weight:650;margin:3px 0;white-space:nowrap}
    .dashboard .comparisons{color:var(--m);font-size:11px;gap:1px 8px;min-height:34px}.dashboard .delta{font-weight:600;white-space:nowrap}
    .dashboard .kpi svg{display:block;margin-top:9px}.dashboard .strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:16px;background:var(--wash);padding:16px;border-radius:9px;margin:10px 0}
    .dashboard .strip b{display:block;font-size:19px;margin:2px 0;font-weight:630}.dashboard .strip small{font-size:11.5px}
    .dashboard .scroll{overflow:auto;max-width:100%;border:1px solid var(--line);border-radius:9px;background:var(--surf);margin-top:10px}
    .dashboard table{border-spacing:0;width:100%;white-space:nowrap;font-size:12px;line-height:1.5}
    .dashboard th,.dashboard td{border-bottom:1px solid var(--line);text-align:right;padding:9px 12px}.dashboard th{color:var(--m);font-weight:500;background:var(--wash)}
    .dashboard tr:last-child td{border:0}.dashboard tbody tr:hover{background:var(--wash)}.dashboard td:first-child,.dashboard th:first-child{text-align:left;position:sticky;left:0;z-index:1;background:var(--surf);font-weight:600}
    .dashboard .link{padding:0;border:0;background:none;font-weight:560}.dashboard .meter{height:4px;border-radius:3px;overflow:hidden;background:var(--wash);margin-top:4px}.dashboard .meter span{display:block;height:100%}
    .dashboard .split{height:9px;background:${t.fill.primary};border-radius:4px;overflow:hidden;margin:8px 0}.dashboard .split div{height:100%;background:var(--a)}
    .dashboard .note{font-size:12px;padding:10px 0;color:var(--m)}.dashboard .heading{font-size:11px;font-weight:600;color:var(--a);letter-spacing:1.6px}
    .dashboard .notes{margin:12px 0}.dashboard .notes td{white-space:normal;min-width:180px;text-align:left}.dashboard .notes td:first-child{min-width:106px}
    .dashboard .break{display:grid;grid-template-columns:1.05fr 1.25fr;gap:18px;align-items:start}.dashboard .num{color:var(--a);font-weight:600}
    .dashboard .heat{display:block;padding:4px 7px;border-radius:4px;min-width:58px}.dashboard .flow td{padding:4px 6px}
    .dashboard .balance{position:relative;height:9px;width:100%;min-width:100px;background:var(--wash);border-radius:2px}.dashboard .balance:before{position:absolute;left:50%;height:100%;width:1px;background:var(--m);content:""}.dashboard .balance span{position:absolute;height:100%}
    .dashboard .labelrow{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}
    @container(max-width:1150px){.dashboard .metrics{display:flex;overflow-x:auto}.dashboard .kpi{flex:1 0 147px}}
    @container(max-width:980px){.dashboard .break,.dashboard .spot{grid-template-columns:1fr;gap:14px}.dashboard .filters{grid-template-columns:repeat(4,minmax(0,1fr))}}
    @container(max-width:660px){.dashboard .filters{grid-template-columns:repeat(3,minmax(0,1fr));position:static}}
    @container(max-width:540px){.dashboard .filters{position:static;gap:6px}.dashboard .strip{grid-template-columns:1fr 1fr;padding:12px;gap:10px}.dashboard .kpi{flex-basis:144px}.dashboard td,.dashboard th{padding:8px}.dashboard select{font-size:12px;padding:3px}}
    .dashboard{max-width:1800px;padding:16px 2% 48px}
    .dashboard .layout{display:grid;grid-template-columns:174px minmax(0,1fr);gap:24px;align-items:start}
    .dashboard article{min-width:0}
    .dashboard nav{position:sticky;top:var(--anchor,95px);margin-top:21px;max-height:calc(100vh - var(--anchor,95px) - 18px);overflow:auto;border-right:1px solid var(--line);padding-right:12px}
    .dashboard nav small{letter-spacing:1px;font-weight:600;margin:4px 8px 12px}
    .dashboard nav button{border:0;border-left:3px solid transparent;text-align:left;display:block;width:100%;background:transparent;border-radius:0 5px 5px 0;padding:9px 6px;line-height:1.5;margin:2px 0;color:var(--m)}
    .dashboard nav button:hover,.dashboard nav button[aria-current=true]{background:var(--wash);color:var(--a);border-color:var(--a);font-weight:600}
    .dashboard nav i{display:inline-block;min-width:20px;margin-right:3px;font-size:10px}
    .dashboard [data-anchor]{scroll-margin-top:var(--anchor,95px)}
    .dashboard .timeline{border:1px solid var(--line);background:var(--surf);border-radius:10px;padding:16px}
    .dashboard .chart{display:grid;overflow:auto;gap:3px;margin:14px 0 8px}
    .dashboard .periodBar{border:0;padding:5px 0;font-size:11px;color:var(--m);background:none;white-space:nowrap}
    .dashboard .periodBar:hover,.dashboard .periodBar[aria-pressed=true]{background:var(--wash);color:var(--a)}
    .dashboard .plot{display:block;position:relative;height:125px;margin:8px 0;border-bottom:1px solid var(--line)}
    .dashboard .plot span{position:absolute;width:22%;left:51%;border-radius:2px}
    .dashboard .plot span:nth-child(2){left:27%;opacity:.55}
    .dashboard .plot span:nth-child(2):last-child{left:35%;width:30%;opacity:1}
    .dashboard .plot .zero{left:0;width:100%;height:1px;background:var(--line)}
    .dashboard summary{color:var(--a);font-size:12px;cursor:pointer;margin-top:10px}
    .dashboard .reconciliation{margin-top:12px;padding:10px 13px;background:var(--surf);border:1px solid var(--line);border-radius:9px}
    .dashboard .reconciliation summary{margin:0;font-size:13px;line-height:1.9}
    .dashboard .reconciliation summary span{color:var(--m);white-space:nowrap}
    .dashboard .reconciliation summary b{color:var(--ink)}
    .dashboard .reconciliation tbody tr:last-child td{background:var(--wash);font-weight:600}
    .dashboard .stamp{display:inline-block;font-size:12px;color:var(--m);font-weight:500;margin-left:12px;letter-spacing:0}
    .dashboard .filters{grid-template-columns:1fr 1fr .95fr .9fr 1.28fr 1fr auto}
    .dashboard .productPicker{position:relative}
    .dashboard .productPicker[open]{z-index:8}
    .dashboard .productPicker summary,.dashboard .productMenu button{display:flex;align-items:center;justify-content:space-between;gap:6px;list-style:none;width:100%;height:32px;font:inherit;color:var(--ink);margin:0;padding:0 10px;white-space:nowrap}
    .dashboard .productPicker summary::-webkit-details-marker{display:none}
    .dashboard .productPicker summary::after{content:"";flex:none;width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin-bottom:3px}
    .dashboard .productPicker>summary{background:var(--surf);border:1px solid var(--line);border-radius:6px}
    .dashboard .productPicker>summary span{overflow:hidden;text-overflow:ellipsis}
    .dashboard .productPicker[open]>summary,.dashboard .productPicker>summary:hover{border-color:var(--a)}
    .dashboard .productPicker[open]>summary::after{transform:rotate(225deg);margin:3px 0 0}
    .dashboard .productMenu{position:absolute;top:calc(100% + 4px);left:0;width:100%;min-width:min(170px,46vw);max-height:var(--menu-room,60vh);overflow:auto;overscroll-behavior:contain;background:var(--surf);border:1px solid var(--line);border-radius:9px;box-shadow:0 5px 18px #17263b22;padding:4px}
    .dashboard .openAbove .productMenu{bottom:calc(100% + 4px);top:auto}
    .dashboard .productMenu button,.dashboard .artBranch summary{border:0;border-radius:5px}
    .dashboard .productMenu button:hover,.dashboard .artBranch summary:hover,.dashboard .productMenu [aria-pressed=true]{background:var(--wash);color:var(--a)}
    .dashboard .productMenu [aria-pressed=true]{font-weight:600}
    .dashboard .productMenu [aria-pressed=true]::after{content:"✓"}
    .dashboard .artBranch:not([open]) summary::after{transform:rotate(-45deg);margin:0 2px 0 0}
    .dashboard .artBranch[open] summary{font-weight:600;color:var(--a)}
    .dashboard .artChildren{border-left:1px solid var(--line);margin:1px 0 3px 15px;padding-left:4px}
    @container(max-width:540px){.dashboard .productPicker{font-size:12px}.dashboard .productPicker summary,.dashboard .productMenu button{padding:0 6px}}
    @container(max-width:1150px){.dashboard .layout{grid-template-columns:146px minmax(0,1fr);gap:12px}.dashboard nav button{font-size:12px}.dashboard .filters{grid-template-columns:repeat(4,minmax(0,1fr))}}
    @container(max-width:760px){.dashboard .layout{display:block}.dashboard nav{display:flex;white-space:nowrap;top:var(--filter-height,0px);background:${t.bg.editor};z-index:4;margin:0;padding:4px 0;border-bottom:1px solid var(--line)}.dashboard nav button{width:auto}.dashboard nav small{display:none}.dashboard .filters{grid-template-columns:repeat(2,minmax(0,1fr));position:static}}
    @media print{.dashboard nav{display:none}.dashboard .layout{display:block}.dashboard .filters{position:static}.dashboard .scroll{overflow:visible}.dashboard section{break-inside:avoid}}
    `),
        createNode("div", { id: "kpi-tip", role: "tooltip", popover: "manual" }),
        createNode("div", { className: "head" },
            createNode("div", null,
                createNode("div", { className: "heading" },
                    "USER OPERATIONS ANALYTICS　/　",
                    time),
                createNode("h1", null,
                    "用户经营分析看板 \u00B7 DEMO",
                    createNode("span", { className: "stamp" },
                        "纯模拟数据 \u00B7 ",
                        db.asof))),
            createNode("div", { className: "tools" },
                tabs(f.view, Object.keys(viewNames), view => change({ view, ...(view === "直客专项" ? { mix: "3", audience: "2" } : {}) }), v => viewNames[v]),
                createNode("button", { onClick: () => change({ method: !f.method }) }, f.method ? "关闭说明" : "模拟规则"))),
        createNode("div", { className: "filters" },
            pick(isJourney ? "观察月" : "报告月", f.m, allMonths, m => change({ m }), x => periodLabel(+x)),
            pick(isJourney ? "基期入口市场" : "市场 / 站点", f.s, options("s", db.sites), s => change({ s })),
            productPicker(),
            pick(scopeLabel, f.g, options("g", choices.g), g => change({ g })),
            pick("成交渠道", f.c, options("c", db.channels), c => change({ c })),
            pick("触达渠道", f.r, options("r", db.channels), r => change({ r })),
            createNode("button", { onClick: () => set({ ...initial, m: f.m, view: f.view, tag: defaultTag(f.view) }) }, "重置筛选")),
        f.notice && createNode("p", { role: "status" }, f.notice),
        f.method && explain,
        createNode("div", { className: "layout" },
            createNode("nav", { "aria-label": "本板块模块" },
                createNode("small", null,
                    viewNames[f.view],
                    "　/　目录")),
            createNode("article", null,
                isJourney ? journeyPanel() : createNode("section", null,
                    title("01", segmented ? `${segment} · 成交与价值` : noVisit ? "成交与价值" : "流量与成交", `${time} · ${grain}`, createNode("div", { className: "tools" },
                        isDirect && tabs(f.mix, ["3", "7", "1", "2"], mix => change({ mix }), v => bucket[+v]),
                        !isNew && tabs(isDirect ? f.audience : f.tag, ["2", "1", "0"], v => change(isDirect ? { audience: v } : { tag: v }), cohortLabels),
                        createNode("small", null, "TR 分子"),
                        tabs(f.rate, ["收入", "净收入"], rate => change({ rate })))),
                    createNode("div", { className: "metrics" },
                        segmented ? trend("成交人数占比", "share", "") : noVisit ? trend("人均主单", "freq", "单") : trend("模拟 MAU", "a", "人"),
                        trend(segmented ? "客群 MTU" : "月成交 MTU", "users", "人"),
                        segmented || noVisit ? trend("月内复购率", "rep", "") : trend(f.c === all ? "转化 CR" : "成交贡献 / MAU", "cr", ""),
                        trend("订单量", "orders", "单"),
                        trend("均价 ASP", "asp", "点"),
                        trend(f.rate === "收入" ? "变现率 TR" : "净 TR", "tr", ""),
                        trend(cmTitle, "cm", "点")),
                    createNode("div", { className: "note" },
                        "成交按下单日，财务按入账日及财务品类　\u00B7　",
                        segmented ? `客群财务归因 ${num(current.fu)} 人，不含未归因金额` : noVisit ? "缺少同口径访问量，改列人均主单和月内复购率" : "MAU 仅按 触达渠道 筛渠道",
                        "　\u00B7　",
                        partial(m) ? `同期对比至 ${db.periods[compareKey(m, 1)]} / ${db.periods[compareKey(m, 12)]}` : "整月同比、环比"),
                    current.base === 0 ? createNode("p", null, current.hasFinance ? "当前范围无当月成交，仍有入账记录。" : "当前筛选没有该客群的成交记录，请切换客群或放宽渠道筛选。") :
                        createNode("div", { className: "labelrow" },
                            createNode("span", null,
                                segment,
                                " MTU 环比",
                                netChange(current.users - prev.users)),
                            selectedTag === 2 ? createNode("span", null,
                                "新客",
                                netChange(current.fresh - prev.fresh),
                                "　/　老客",
                                netChange(current.old - prev.old)) :
                                createNode("span", null,
                                    "月内复购 ",
                                    num(current.repeats),
                                    " 人　/　人均主单 ",
                                    num(current.freq, 2),
                                    " 单")),
                    reconciliation()),
                !isJourney && history(),
                isNew && newPanel(),
                isDirect && directPanel(),
                full && drivers(),
                f.view === "老客专项" && tag === 0 && ageSources(),
                f.view === "老客专项" && createNode("section", null,
                    title("R2", `${tagName(f.tag)}经营 · 业绩、复购与留存`, `${time} · ${tagName(f.tag)} MTU ${num(ref.users)} 人 · M1 锁定上月身份和筛选范围`, tabs(f.tag, ["0", "1", "2"], tag => change({ tag }), tagName)),
                    strip([[cmTitle + " / 点", compact(ref.cm), `归因人均 ${num(ref.value, 2)} 点 · ${num(ref.fu)} 人`],
                        ["月内复购率", pct(cohort.rep, 2), `≥2 单 ${num(cohort.repeats)} / ${num(ref.base)} 人`],
                        ["M1 成交留存率", pct(cohort.ret, 2), `留存 ${num(retained)} / ${num(cohort.prev)} 人`],
                        ["上月客群未留存 / 人", num(cohort.prev - retained), `上月${tagName(f.tag)} · 本月同范围未下单`]]),
                    createNode("div", { className: "break" },
                        createNode("div", null,
                            createNode("p", null, "成交留存 \u00B7 基期客群追踪 / 人"),
                            grid(["观察期", "基期人数", "次月成交", "M1 留存"], cycle.map(j => { const z = stats(j, f, tag); return [`${periodLabel(j - 1)} → ${periodLabel(j)}`, num(z.prev), num(z.kept), createNode("div", null,
                                    pct(z.ret, 2),
                                    meter(z.ret))]; }))),
                        createNode("div", null,
                            createNode("p", null, "复购与业绩 \u00B7 当月客群"),
                            grid(["月份", "主单 / 人", "复购率", "财务收入 / 点", "CM2 / 点"], cycle.map(j => { const z = stats(j, f, tag); return [periodLabel(j), num(div(z.unique, z.base), 2), pct(z.rep, 2), compact(z.rev), compact(z.cm)]; })))),
                    createNode("div", { className: "head", "data-module": "业绩拆分", style: { marginTop: 18 } },
                        createNode("div", null,
                            createNode("b", null,
                                tagName(f.tag),
                                "业绩拆分 \u00B7 ",
                                dims[dim]),
                            createNode("small", null,
                                time,
                                " \u00B7 同维度横向对比，保留其余筛选 \u00B7 点击行名下钻")),
                        createNode("div", { className: "tools" },
                            tabs(dim, ["s", "p", "c", "r", "g"], dim => change({ dim }), v => dims[v]),
                            pick("降序", f.rank, Object.keys(labelsBySort), rank => change({ rank }), v => labelsBySort[v]))),
                    grid([dims[dim], "MTU / 人", "环比", "月频次", "月内复购", "M1 留存", "归因 UID / 人", ...priceTitles], ranking.map(({ v, z }) => [
                        createNode("button", { className: "link", onClick: () => drill(dim, v) },
                            f[dim] === v ? "✓ " : "",
                            name(v)),
                        createNode("div", null,
                            num(z.users),
                            meter(div(z.users, peak))),
                        delta(z.mom) ?? "—", num(z.freq, 2), pct(z.rep), pct(z.ret), num(z.fu), ...price(z)
                    ]))),
                f.view === "老客专项" && retentionPanel(tag),
                f.view === "老客专项" && createNode("section", null, scopeSummary()),
                isNew && l && createNode("section", null,
                    title("N5", "新客价值 · 模拟 LTV", "教学假设：未来一年频次 = 1 + 3 × 首月复购率；每单贡献沿用模拟首月均值。"),
                    strip([["净 LTV / 人", num(l.net, 2), "模拟年频次 × 单均贡献"], ["年频次", num(l.frequency, 2), "次 / 人"], ["单均收益", num(l.gain, 2), "模拟"], ["单均成本", num(l.cost, 2), "模拟"]]),
                    tabs(f.ltab, ["成交渠道", "成交品类"], ltab => change({ ltab })),
                    grid([f.ltab, "新客", "年频次", "模拟 LTV / 人"], lItems.map(({ v, z }) => [name(v), num(z.n), num(z.frequency, 2), num(z.net, 2)]))),
                createNode("div", { className: "note" },
                    time,
                    "　\u00B7　纯模拟数据　\u00B7　— 表示缺少可比基期或分母　\u00B7　模拟规则见页首"))));
}

render()
})();
