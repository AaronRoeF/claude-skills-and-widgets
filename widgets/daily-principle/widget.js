// Daily principle: one line a day from a list of principles shown with no name, plus classic quotes with their author's name.
// The palette of aaronfulkerson.com: Ivory, Slate, Green, Blue, Gray.
const MINE = [
  "How you do anything is how you do everything.", "The grass is greenest where you water it.", "Always optimize for freedom.",
  "You are not what you think. You are what you do.", "Things don't get easier. You get better.", "Greatness is achieved through consistency, not intensity.",
  "When you can be clever or simple, pick simple.", "Be kind, live free, and love hard.", "Think big. Live simply.", "Feedback is a gift.",
  "Leaders are in the service of those they lead.", "Be vulnerable. Ask for help.", "Never speak badly of yourself, even when joking.",
  "Be positive. It's contagious, and you'll never regret it.", "Be generous with trust. Guard your time.", "Say what you mean, directly and with kindness.",
  "Action demonstrates priorities.", "Results come from what you inspect, not what you expect.", "Optimism is the best prevention for regret.",
  "Every setback I've had has turned out to be an advancement.", "The truth is simple and quiet. Lies are loud and complex.", "Letting go opens space to grow.",
  "Always leave something better than you found it.", "Love the process. Love the people. The results will follow.",
  "The best way to stay young is to keep your sense of wonder.", "Follow the magic in the world with wonder and delight.",
  "Progress hides behind childlike curiosity sustained by adult discipline.", "Don't walk in apologizing for being there. Walk in like you own it.",
  "Courage, enthusiasm and persistence will accomplish almost anything.", "Envy is your unrealized potential projected onto others.",
  "Adventure can be found anywhere. So can learning.", "Will this matter in six months?", "Find your people.", "Praise others. Don't expect praise.",
  "Winning an argument destroys someone's reality. Make sure it's worth it.", "Joy doesn't come from what you do. It comes from within and flows into what you do.",
  "You can bring a little joy to the world every day.", "Your thoughts steer you. Be intentional about what you think.", "Money spent on travel and books makes you richer.",
  "Keep learning. Be kind. Everything works out.", "Accepting the challenge matters more than winning or losing.", "Arete."];
const QUOTES = [   // the words of others, each with its author's name
  ["Waste no more time arguing what a good man should be. Be one.", "Marcus Aurelius"], ["The universe is change; our life is what our thoughts make it.", "Marcus Aurelius"],
  ["We suffer more often in imagination than in reality.", "Seneca"], ["While we are postponing, life speeds by.", "Seneca"],
  ["Difficulties strengthen the mind, as labor does the body.", "Seneca"],
  ["No man is free who is not master of himself.", "Epictetus"], ["A journey of a thousand miles begins with a single step.", "Lao Tzu"],
  ["Nothing great was ever achieved without enthusiasm.", "Ralph Waldo Emerson"], ["Trust thyself: every heart vibrates to that iron string.", "Ralph Waldo Emerson"],
  ["The only way to have a friend is to be one.", "Ralph Waldo Emerson"], ["Simplify, simplify.", "Henry David Thoreau"], ["Live in each season as it passes.", "Henry David Thoreau"],
  ["We are what we repeatedly do.", "Will Durant"], ["This above all: to thine own self be true.", "William Shakespeare"],
  ["Forever is composed of nows.", "Emily Dickinson"], ["Character is destiny.", "Heraclitus"], ["The unexamined life is not worth living.", "Socrates"],
  ["Fortune favors the bold.", "Virgil"], ["Dare to be wise. Begin.", "Horace"], ["Well done is better than well said.", "Benjamin Franklin"],
  ["If there is no struggle, there is no progress.", "Frederick Douglass"], ["To strive, to seek, to find, and not to yield.", "Alfred, Lord Tennyson"]];
const ALL = [...MINE.map(text => ({ text })), ...QUOTES.map(([text, name]) => ({ text, name }))];   // a line with no verified author carries no name
const SLATE = "#141413", GREEN = "#10BA87", BLUE = "#00B0FF";
const COPY = "https://aaronroef.github.io/claude-skills-and-widgets/widgets/daily-principle/copy/#";   // a widget cannot write to the clipboard: this page shows the line with a Copy button
const P = (light, dark) => ({ light, dark }), FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FAF9F5", SLATE), INK = P(SLATE, "#FAF9F5"), GRAY = P("#5F6368", "#FAF9F5B8"), HEART = P("#0B8A63", GREEN), FAINT = { color: INK, opacity: 0.2 };
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: BLUE, color: INK, lineGap: 3, padding: 4, ...FULL };
// from start.js, as they are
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
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

// The deck: every line once in a shuffled order, a favorite twice. The seed in the state makes each render draw the same.
const rnd = s => (s.seed = (s.seed * 16807) % 2147483647) / 2147483647;
const shuffle = (a, s) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const build = (s, ok) => {
  const deck = shuffle(ALL.map((_, i) => i).filter(ok), s), n = deck.length;
  for (const f of shuffle(s.favs.filter(ok), s)) deck.splice((deck.indexOf(f) + Math.ceil(n / 2) + Math.floor(rnd(s) * 5)) % (deck.length + 1), 0, f);
  s.deck = deck; s.size = deck.length;
};
const draw = (s, ok) => { for (let k = 0; k < 400; k++) { if (!s.deck.length) build(s, ok); const i = s.deck.shift(); if (ok(i) && i !== s.cur) { s.cur = i; break; } } return s; };
const sync = (s, today, ok) => {   // the line of today: a new one for each day that has begun
  if (s.day == null || s.cur == null) { s.day = today; draw(s, ok); }
  else if (today > s.day) { for (let k = Math.min(today - s.day, 400); k > 0; k--) draw(s, ok); s.day = today; }
  if (!ok(s.cur)) draw(s, ok);
  return s;
};
const okOf = ctx => (settingsOf(ctx).option === "My principles" ? i => i < MINE.length : i => i < ALL.length);
const live = ctx => sync(ctx.state, dayOf(ctx.now, ctx.timeZone), okOf(ctx));
const keyOf = s => s.day + ":" + s.cur, TALL = ["large", "extraLarge", "extraWide"];
const view = ctx => sync(JSON.parse(JSON.stringify(ctx.state)), dayOf(ctx.now, ctx.timeZone), okOf(ctx));   // today's line, with no change to the state
const ask = async (ctx, v) => {   // the question for practice, once for each line of a day. v: the state that is shown
  const s = ctx.state;
  if (s.q?.key === keyOf(v)) return;
  try {
    const a = await claude.ask("Principle: " + ALL[v.cur].text, { maxTokens: 80, system: "Write one short, concrete question that helps a person practice this principle today. Plain words, about one specific action or moment of today. No slogans, no cheerleading, no praise, no quotation marks, no preamble. At most 100 characters. Reply with the question alone." });
    const text = String(a).trim().split("\n")[0].replace(/^["'\u201C]+|["'\u201D]+$/g, "").slice(0, 140);
    if (text) s.q = { key: keyOf(v), text };
  } catch (e) { console.log("question: " + e.message); }
};
const fit = (n, w, h, sizes, gap) => sizes.find(f => Math.ceil(n * 0.56 * f / w + 0.4) * (1.2 * f + gap) <= h) ?? sizes.at(-1);

widget = {
  layout: 2,
  settings: { option: { title: "Library", type: "list", choices: ["Mine + quotes", "My principles"], default: "Mine + quotes", reload: true } },
  perSettings: ["q"],
  initialState: { day: null, cur: null, deck: [], size: 0, favs: [], seed: 20261223, q: null },
  refreshMinutes: 60,
  async load(ctx) { await ask(ctx, view(ctx)); },
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    async next(ctx) { draw(live(ctx), okOf(ctx)); if (TALL.includes(ctx.family)) await ask(ctx, ctx.state); },
    fav(ctx) {
      const s = live(ctx), at = s.favs.indexOf(s.cur);
      if (at >= 0) s.favs.splice(at, 1); else { s.favs.push(s.cur); if (s.deck.length > 4) s.deck.splice(Math.ceil(s.deck.length / 2), 0, s.cur); }
    },
  },
  render(ctx) {
    const f = ctx.family, ok = okOf(ctx), s = sync(JSON.parse(JSON.stringify(ctx.state)), dayOf(ctx.now, ctx.timeZone), ok), item = ALL[s.cur] ?? ALL[0], fav = s.favs.includes(s.cur);
    const n = item.text.length, question = s.q?.key === keyOf(s) ? s.q.text : "";
    const words = (w, h, sizes, gap = 3, small = 15, shrink = 1) => { const room = h - (item.name ? small + 7 : 0), font = fit(n, w, room, sizes, gap);   // shrink: only small lets a long line go below 13, as asked
      return VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "topLeading" },
        Text(item.text, { font, weight: "bold", color: INK, lineGap: gap, lineLimit: Math.max(1, Math.floor(room / (1.2 * font * shrink + gap))), minScale: shrink < 1 ? shrink : Math.max(13 / font, 0.75), accentable: true, ...LEFT }),
        item.name ? Text(small < 15 && item.name.length > 16 ? item.name.split(" ").at(-1) : item.name, { font: small, color: GRAY, lineLimit: 1, minScale: 0.9, ...LEFT }) : null); };
    const seen = s.size ? s.size - s.deck.length : 1, total = s.size || ALL.length;   // the place in this round of the deck
    const rule = h => ZStack({ align: "top", width: 6, height: h, clip: "capsule" }, Rectangle({ fill: FAINT }), Rectangle({ fill: GREEN, height: Math.max(8, h * seen / total) }));
    const ruled = (w, h, sizes, foot) => HStack({ spacing: 12, height: h, maxWidth: "infinity" }, rule(h),
      foot ? VStack({ align: "leading", spacing: 0, ...FULL }, words(w - 16, h - 20, sizes), Text(seen + " of " + total + " this round", { font: 13, color: GRAY, lineLimit: 1, height: 20, ...LEFT })) : words(w - 16, h, sizes));
    const heart = (size, o = {}) => Button({ action: "fav" }, Icon("heart", { style: fav ? "fill" : undefined, color: fav ? HEART : GRAY, font: 17, width: size, height: size, label: fav ? "Favorite, saved" : "Save as favorite", effect: { value: fav ? 1 : 0 }, ...o }));
    const copy = (size, o = {}) => Link(COPY + encodeURIComponent(item.text), Icon("copy", { font: 17, color: GRAY, width: size, height: size, label: "Copy quote", ...o }));
    const round = size => Button({ action: "next" }, Icon("arrow-right", { label: "Next", font: 17, weight: "semibold", color: SLATE, width: size, height: size, background: BLUE, clip: "circle" }));
    const next = (height, o = {}) => Button({ action: "next" }, HStack({ spacing: 6, height, padding: { horizontal: 16 }, background: BLUE, clip: "capsule", ...o },
      Text("Next", { font: 15, weight: "semibold", color: SLATE, lineLimit: 1 }), Icon("arrow-right", { font: 17, weight: "semibold", color: SLATE })));
    const asks = Text(question, { font: 17, color: GRAY, lineLimit: 4, minScale: 0.8, height: 96, ...LEFT, frameAlign: "topLeading", hidden: !question });
    const keys = HStack({ spacing: 8, margin: { trailing: -4, bottom: -4 } }, heart(32, { height: 40, frameAlign: "leading" }), copy(32, { height: 40 }), next(40, { maxWidth: "infinity" }));
    const coming = rows => { const c = JSON.parse(JSON.stringify(s)), list = []; for (let k = 0; k < rows; k++) list.push(ALL[draw(c, ok).cur]);
      return VStack({ align: "leading", spacing: 12 }, Text("Coming next", { font: 15, color: GRAY, lineLimit: 1, ...LEFT }),
        list.map(r => Text(r.text, { font: 15, color: INK, lineLimit: 3, ...LEFT }))); };
    const more = rows => (question ? [asks, Spacer({ minLength: 12, maxHeight: 12 }), rows > 1 ? coming(rows - 1) : null] : coming(rows));   // with no question yet: what comes next
    if (f === "small") return VStack({ ...ROOT, align: "leading", spacing: 0 }, words(122, 86, [17, 15, 13], 0, 13, s.cur < MINE.length ? 0.75 : 0.85), Spacer({ minLength: 4 }),
      HStack({ spacing: 8, margin: { trailing: -4, bottom: -4 } }, heart(32, { frameAlign: "leading" }), Spacer({ minLength: 0 }), round(32)));
    if (f === "medium") return HStack({ ...ROOT, spacing: 12 }, ruled(250, 122, [20, 17, 15], true),
      VStack({ align: "trailing", spacing: 0, width: 40 }, heart(32, { frameAlign: "topTrailing" }), Spacer({ minLength: 8 }), copy(32), Spacer({ minLength: 8 }), VStack({ margin: { trailing: -4, bottom: -4 } }, round(40))));
    if (f === "extraWide") return HStack({ ...ROOT, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 0, ...FULL }, ruled(335, 240, [28, 20, 17]), Spacer({ minLength: 16 }), keys),
      VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" }, more(3), Spacer({ minLength: 0 })));
    return VStack({ ...ROOT, align: "leading", spacing: 0 }, ruled(302, 150, [28, 20, 17]), Spacer({ minLength: 16, maxHeight: 16 }),
      more(f === "extraLarge" ? 3 : 1), Spacer({ minLength: 8 }), keys);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Icon("compass", { font: 28, label: "Principle of the day" }),
    rectangular: ctx => { const s = sync(JSON.parse(JSON.stringify(ctx.state)), dayOf(ctx.now, ctx.timeZone), okOf(ctx)), item = ALL[s.cur] ?? ALL[0];
      return Text(item.text, { font: 15, weight: "semibold", lineLimit: 3, minScale: 0.6, ...LEFT }); },
    inline: ctx => { const s = sync(JSON.parse(JSON.stringify(ctx.state)), dayOf(ctx.now, ctx.timeZone), okOf(ctx)), item = ALL[s.cur] ?? ALL[0];
      return Text(item.text.length <= 24 ? item.text : "Principle of the day"); },
  },
};
