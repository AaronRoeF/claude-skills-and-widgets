// Meditation streak: a mala of days. Each bead is a day, filled when you sat.
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, effect, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color, effect }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, "#141413", { height: 40, padding: { horizontal: 16 }, background: "#00B0FF", ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args, hidden: o.hidden }, Icon(icon, { label, font: 17, weight: "semibold", color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

// The palette of aaronfulkerson.com: Ivory, Slate, Green, Gray, Dark ivory.
const S = system({ ground: { light: "#FAF9F5", dark: "#141413" }, well: { light: "#E8E6DC", dark: "#2E2E2B" }, ink: { light: "#141413", dark: "#FAF9F5" }, gray: { light: "#5F6368", dark: "#FAF9F5B8" }, accent: { light: "#10BA87", dark: "#10BA87" }, muted: { light: "#5F6368", dark: "#FAF9F59E" } });
const { t, second, hero, main, quiet, round, root } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const VIEWS = ["week", "month", "half"], VIEW_NAME = { week: "Week", month: "Month", half: "6 mo" };

const todayOf = ctx => dayOf(ctx.now, ctx.timeZone);
const markOf = ctx => day => (ctx.state.log[day] ? true : undefined);
const nav = ctx => (ctx.state.nav ?? {})[ctx.family] ?? { view: "week", off: 0 };
const info = ctx => {
  const today = todayOf(ctx), mark = markOf(ctx), days = Object.keys(ctx.state.log).map(Number).filter(d => d <= today);
  const first = days.length ? Math.min(...days) : today;
  return { today, done: !!ctx.state.log[today], n: streak(mark, today), best: bestStreak(mark, first, today), total: days.length, any: days.length > 0 };
};
const verdict = i => (i.done ? "Present today" : i.n > 0 ? "Keep it going" : i.any ? "Begin again today" : "Begin today");
const did = (ctx, d, today) => d <= today && !!ctx.state.log[d];

// The main button: same place and size in each state. The check bounces when you sit.
const toggle = (ctx, i, o = {}) => i.done
  ? quiet("Undo", "undo", undefined, { icon: "arrow-bend-up-left", height: o.height ?? 40, ...o })
  : main("Here now", "done", undefined, { icon: "check", effect: { value: Object.keys(ctx.state.log).length }, height: o.height ?? 40, ...o });

// The mala: N days as beads on a thread, today ringed.
const beadW = (n, h) => Math.floor(h * (n + (n - 1) * 0.35));
const beads = (ctx, i, n, h) => {
  const days = daysFrom(i.today - n + 1, n), w = beadW(n, h);
  return ZStack({ width: w, height: h },
    Capsule({ fill: { color: S.ink, opacity: 0.2 }, height: 2, width: w }),
    Dots({ data: days.map(d => (ctx.state.log[d] ? 1 : 0)), columns: n, gap: 0.35, shape: "circle", color: S.accent, empty: S.well, today: n - 1, width: w, height: h, label: count(days.filter(d => ctx.state.log[d]).length, "day") + " of the last " + n }));
};

// Views. Each returns { range, body } for a content area of height h.
const weekView = (ctx, i, off, h) => {
  const days = daysFrom(weekOf(i.today)[0] - 7 * off, 7), d0 = days[0], d6 = days[6];
  const range = off === 0 ? "This week" : sayDay(d0, ctx.locale, { month: "short", day: "numeric" }) + " – " + sayDay(d6, ctx.locale, { month: "short", day: "numeric" });
  const size = Math.min(h - 22, 40);
  const cell = d => {
    const on = did(ctx, d, i.today), future = d > i.today, isToday = d === i.today;
    const name = sayDay(d, ctx.locale, { weekday: "long", month: "short", day: "numeric" });
    const bead = ZStack({ width: size, height: size },
      Circle({ fill: on ? S.accent : future ? { color: S.ink, opacity: 0.06 } : S.well }),
      isToday && !on ? Circle({ stroke: S.ink, lineWidth: 2 }) : null,
      on ? Icon("check", { font: 17, weight: "bold", color: "#141413", effect: { value: on ? 1 : 0 } }) : null);
    const face = VStack({ spacing: 4, maxWidth: "infinity" }, t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, isToday ? "semibold" : "regular", { color: isToday ? S.ink : S.muted }), bead);
    return future ? face : Button({ action: "toggleDay", args: { day: d }, maxWidth: "infinity" }, VStack({ spacing: 4, maxWidth: "infinity", label: (on ? "Sat, " : "Not yet, ") + name }, face));
  };
  return { range, body: HStack({ spacing: 4 }, days.map(cell)) };
};
const tallies = (cols, h) => HStack({ spacing: 8, align: "bottom" }, cols.map(c => VStack({ spacing: 4, maxWidth: "infinity" },
  ZStack({ align: "bottom", width: 12, height: Math.max(12, h - 44) }, Capsule({ fill: c.n > 0 ? S.accent : { color: S.ink, opacity: 0.25 }, width: 12, height: Math.max(12, (h - 44) * (c.of ? c.n / c.of : 0)), accentable: c.n > 0 })),
  t(String(c.n), 17, "bold", { color: c.now ? S.ink : S.gray, monospacedDigit: true }),
  t(c.label, 13, c.now ? "semibold" : "regular", { color: c.now ? S.ink : S.muted, label: c.label + ", " + c.n + " of " + c.of + " days" }))));
const monthIndex = day => { const p = partsOf(day); return p.year * 12 + p.month - 1; };
const monthDays = m => { const y = Math.floor(m / 12), mo = (m % 12) + 1; return [dayAt(y, mo, 1), dayAt(y, mo + 1, 0)]; };
const monthView = (ctx, i, off, h) => {
  const m = monthIndex(i.today) - off, [first, last] = monthDays(m), cols = [];
  for (let s = weekOf(first)[0]; s <= last; s += 7) {
    const a = Math.max(s, first), b = Math.min(s + 6, last, i.today);
    const n = a > b ? 0 : daysFrom(a, b - a + 1).filter(d => ctx.state.log[d]).length;
    cols.push({ n, of: Math.min(s + 6, last) - a + 1, label: sayDay(a, ctx.locale, { month: "short", day: "numeric" }), now: i.today >= s && i.today <= s + 6 });
  }
  return { range: sayDay(first, ctx.locale, { month: "long", year: "numeric" }), body: tallies(cols, h) };
};
const halfView = (ctx, i, off, h) => {
  const end = monthIndex(i.today) - 6 * off, cols = [];
  for (let m = end - 5; m <= end; m++) {
    const [first, last] = monthDays(m), n = first > i.today ? 0 : daysFrom(first, Math.min(last, i.today) - first + 1).filter(d => ctx.state.log[d]).length;
    cols.push({ n, of: last - first + 1, label: sayDay(first, ctx.locale, { month: "short" }), now: m === monthIndex(i.today) });
  }
  const [a] = monthDays(end - 5), [, b] = monthDays(end);
  return { range: sayDay(a, ctx.locale, { month: "short", year: "numeric" }) + " – " + sayDay(b, ctx.locale, { month: "short", year: "numeric" }), body: tallies(cols, h) };
};
const viewOf = (ctx, i, h) => { const { view, off } = nav(ctx); return (view === "month" ? monthView : view === "half" ? halfView : weekView)(ctx, i, off, h); };

// The bar of views: which view, earlier, later.
const navBar = (ctx, lead) => {
  const { view, off } = nav(ctx), next = VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length];
  return HStack({ spacing: 8, height: 32 }, lead, Spacer({ minLength: 0 }),
    quiet(VIEW_NAME[view], "setView", undefined, { icon: "arrows-left-right", font: 13, padding: { horizontal: 10 }, width: 96 }),
    round("caret-up", "Earlier", "shift", { by: 1 }, { border: { color: { color: S.ink, opacity: 0.2 }, width: 1 }, clip: "circle" }),
    round("caret-down", "Later", "shift", { by: -1 }, { hidden: off === 0, border: { color: { color: S.ink, opacity: 0.2 }, width: 1 }, clip: "circle" }));
};
const browse = (ctx, i, lead, h) => { const v = viewOf(ctx, i, h); return VStack({ align: "leading", spacing: 6 }, navBar(ctx, lead), second(v.range, 13), VStack({ height: h, spacing: 0 }, v.body, Spacer({ minLength: 0 }))); };

const head = s => t(s, 17, "semibold", LEFT);
const top = (ctx, i) => HStack({ spacing: 16, align: "top" },
  VStack({ align: "leading", spacing: 6, ...LEFT }, hero("Meditation streak", count(i.n, "day"), 34, { minScale: 0.8 }), second(verdict(i))),
  toggle(ctx, i, { margin: { trailing: -4 }, layoutPriority: 1 }));
const year = (ctx, i, w) => {
  const start = weekOf(i.today)[0] - (w - 1) * 7, days = daysFrom(start, w * 7);
  return Dots({ data: days.map(d => (d > i.today ? 0 : ctx.state.log[d] ? 1 : 0)), rows: 7, gap: 0.3, shape: "rounded", color: S.accent, empty: S.well, today: i.today - start, maxWidth: "infinity", label: "Last " + w + " weeks" });
};
const stats = i => HStack({ spacing: 16 }, t("Best " + count(i.best, "day"), 15, "semibold"), second(count(i.total, "session")), Spacer({ minLength: 0 }));

widget = {
  layout: 2,
  initialState: { log: {}, nav: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    done(ctx) { ctx.state.log[todayOf(ctx)] = ctx.now; },
    undo(ctx) { delete ctx.state.log[todayOf(ctx)]; },
    toggleDay(ctx, args) { const d = +args?.day; if (!(d <= todayOf(ctx))) return; if (ctx.state.log[d]) delete ctx.state.log[d]; else ctx.state.log[d] = ctx.now; },
    setView(ctx) { const n = nav(ctx); ctx.state.nav = { ...(ctx.state.nav ?? {}), [ctx.family]: { view: VIEWS[(VIEWS.indexOf(n.view) + 1) % VIEWS.length], off: 0 } }; },
    shift(ctx, args) { const n = nav(ctx); ctx.state.nav = { ...(ctx.state.nav ?? {}), [ctx.family]: { view: n.view, off: Math.min(520, Math.max(0, n.off + (+args?.by || 0))) } }; },
  },
  leftOut: { small: ["toggleDay", "setView", "shift"], medium: ["done", "undo"] },
  render(ctx) {
    const i = info(ctx), f = ctx.family, gap = Spacer({ minLength: 8 });
    let body;
    if (f === "small") body = [hero("Meditation", count(i.n, "day"), 28, { minScale: 0.8, ...LEFT }), gap, beads(ctx, i, 7, 13), gap, toggle(ctx, i, { height: 36, maxWidth: "infinity", padding: { horizontal: 8 }, margin: { horizontal: -4, bottom: -4 } })];
    else if (f === "medium") body = [browse(ctx, i, t(i.n + "-day streak", 17, "bold", { accentable: true, contentTransition: "numericText", minScale: 0.8 }), 62)];
    else if (f === "large") body = [top(ctx, i), Spacer({ minLength: 16 }), browse(ctx, i, null, 120), Spacer({ minLength: 16 }), stats(i)];
    else {
      const other = nav(ctx).view === "week" ? { name: "Last 6 months", v: halfView(ctx, i, 0, 130) } : { name: "This week", v: weekView(ctx, i, 0, 70) };
      body = [top(ctx, i), Spacer({ minLength: 16 }), browse(ctx, i, null, 130), Spacer({ minLength: 16 }), head(other.name), Spacer({ minLength: 8 }), VStack({ height: 130 }, other.v.body), Spacer({ minLength: 16 }), stats(i)];
    }
    return VStack({ ...root, align: "leading", spacing: 0, design: "rounded" }, body);
  },
  lockScreen: {
    circular: ctx => { const i = info(ctx); return VStack({ spacing: 0 }, Icon(i.done ? "check" : "flower-lotus", { font: 15, label: i.done ? "Present today" : "Not yet today" }), Text(String(i.n), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const i = info(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("Meditation", { font: 15, weight: "semibold", lineLimit: 1 }), Text(i.n + "-day streak", { font: 15, lineLimit: 1, minScale: 0.6 }), Text(i.done ? "Present today" : "Not yet today", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => Text("Meditation · " + count(info(ctx).n, "day")),
  },
  control: ctx => { const i = info(ctx); return { title: "Here now", value: i.done ? "Present today" : i.n + "-day streak", icon: "check", action: "done" }; },
};
