// A daily checklist of bold blocks: tap a block to tick it. Ticks clear at midnight.
const ITEMS = ["Gym", "A shit ton of water", "Research on video", "Make video", "Post videos"];

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const GROUND = { light: "#6B2AA0", dark: "#451B69" }, WELL = { light: "#571F84", dark: "#331150" }, INK = "#FFFFFF", GRAY = "#FFFFFFC7", MUTED = "#FFFFFFBF";
const ACCENT = "#FFC9E1", ON_INK = "#3D0F5E", TRACK = { color: "#FFFFFF", opacity: 0.18 };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const base = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL, align: "leading", spacing: 0 };

const todayOf = ctx => dayOf(ctx.now, ctx.timeZone);
const doneOf = ctx => (ctx.state.day === todayOf(ctx) ? (ctx.state.done || []).filter(x => ITEMS.includes(x)) : []);
const save = (ctx, done) => { const today = todayOf(ctx), log = {};
  for (const [k, v] of Object.entries(ctx.state.log || {})) if (+k >= today - 30) log[k] = v;
  log[today] = done.length; ctx.state.done = done; ctx.state.day = today; ctx.state.log = log; };

widget = {
  layout: 2,
  initialState: { done: [], day: null, log: {} },   // done: in the order of the taps, so that undo knows the last one. log: items done per day
  refreshMinutes: 720,
  leftOut: { medium: ["undo"], large: ["undo"], extraLarge: ["undo"] },   // there a second tap on the block takes it back
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx, a) { const d = doneOf(ctx); save(ctx, d.includes(a.name) ? d.filter(x => x !== a.name) : [...d, a.name]); },
    undo(ctx) { save(ctx, doneOf(ctx).slice(0, -1)); },
    reset(ctx) { save(ctx, []); },
  },
  render(ctx) {
    const H = ctx.height, W = ctx.width, f = ctx.family, n = ITEMS.length, done = doneOf(ctx), open = ITEMS.filter(x => !done.includes(x)), left = open.length;
    const has = x => done.includes(x);
    const count = left ? left + " left" : "Done";
    const hero = font => VStack({ align: "leading", spacing: 2 }, t("Today's list", 15, "regular", { color: GRAY }), t(count, font, "bold", { contentTransition: "numericText", accentable: true }));
    const mark = (on, o = {}) => Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", font: 20, color: on ? ON_INK : { color: INK, opacity: 0.75 }, label: on ? "Done" : "Not done", ...o });
    // The motif: each item is a block that turns pink when it is done.
    const block = (x, h, font = 15) => { const on = has(x);
      return Button({ action: "toggle", args: { name: x } }, HStack({ align: "top", spacing: 8, padding: 12, height: h, maxWidth: "infinity", background: on ? ACCENT : WELL, cornerRadius: 16 },
        t(x, font, "semibold", { color: on ? ON_INK : INK, lineLimit: 2, ...LEFT }), mark(on))); };
    const resetBlock = h => Button({ action: "reset", hidden: !done.length }, HStack({ spacing: 6, padding: { horizontal: 12 }, height: h, maxWidth: "infinity", border: { color: { color: INK, opacity: 0.4 }, width: 1.5 }, cornerRadius: 16 },
      Icon("arrow-counter-clockwise", { font: 17, weight: "semibold", color: INK }), t("Reset", 15, "semibold", { padding: { trailing: 4 } })));
    const grid = (h, font) => { const cells = [...ITEMS.map(x => block(x, h, font)), resetBlock(h)], rows = [];
      for (let i = 0; i < cells.length; i += 2) rows.push(HStack({ spacing: 8 }, cells[i], cells[i + 1] ?? Spacer({ minLength: 0 })));
      return VStack({ spacing: 8, margin: { horizontal: -4 } }, rows); };
    const ring = d => ZStack({ width: d, height: d, label: done.length + " of " + n + " done" },
      Circle({ stroke: TRACK, lineWidth: 12 }),
      Circle({ stroke: ACCENT, lineWidth: 12, lineCap: "round", trim: [0, done.length / n], rotation: -90 }),
      t(done.length + "/" + n, 20, "bold", { contentTransition: "numericText" }));
    const today = todayOf(ctx), days = daysFrom(today - 6, 7);
    const week = w => VStack({ align: "leading", spacing: 6 }, t("This week", 15, "semibold"),
      Dots({ data: days.map(d => Math.min(1, (d === today ? done.length : ctx.state.log?.[d] ?? 0) / n)), columns: 7, gap: 0.3, shape: "rounded", color: ACCENT, empty: TRACK, today: 6, width: w, height: Math.ceil(w / 7), label: "Items done each day this week" }),
      HStack({ spacing: 0, width: w }, days.map(d => t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, "regular", { color: MUTED, maxWidth: "infinity" }))));

    if (f === "small") {
      const undo = Button({ action: "undo", hidden: !done.length }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: GRAY, width: 32, height: 32 }));
      return VStack(base, HStack({ align: "top", spacing: 0 }, hero(28), Spacer({ minLength: 0 }), VStack({ margin: { top: -4, trailing: -4 } }, undo)), Spacer({ minLength: 0 }),
        left ? Button({ action: "toggle", args: { name: open[0] } }, HStack({ spacing: 6, padding: { horizontal: 12 }, height: 44, background: WELL, cornerRadius: 16, ...WIDE }, mark(false, { label: "" }), t(open[0], 13, "semibold", { lineLimit: 2, padding: { trailing: 4 }, ...LEFT })))
             : Button({ action: "reset" }, HStack({ spacing: 6, height: 40, clip: "capsule", background: INK, ...WIDE }, Icon("arrow-counter-clockwise", { font: 17, weight: "semibold", color: ON_INK }), t("Reset", 15, "semibold", { color: ON_INK, padding: { trailing: 4 } }))));
    }
    if (f === "medium") {
      const row = x => { const on = has(x);
        return Button({ action: "toggle", args: { name: x } }, HStack({ spacing: 8, height: (H - 64) / 2, maxWidth: "infinity" },
          Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", font: 20, color: on ? ACCENT : { color: INK, opacity: 0.75 }, label: on ? "Done" : "Not done" }),
          t(x, 13, "semibold", { color: on ? MUTED : INK, lineLimit: 2, padding: { trailing: 4 }, ...LEFT }))); };
      return HStack({ ...base, align: "top", spacing: 16 },
        VStack({ align: "leading", spacing: 0, width: 120, maxHeight: "infinity" }, hero(28), Spacer({ minLength: 0 }),
          HStack({ spacing: 8, margin: { bottom: -4 } }, Dots({ data: ITEMS.map(x => (has(x) ? 1 : 0)), columns: n, gap: 0.4, color: ACCENT, empty: TRACK, width: 76, label: done.length + " of " + n + " done" }),
            Button({ action: "reset", hidden: !done.length }, Icon("arrow-counter-clockwise", { label: "Reset", font: 17, color: GRAY, width: 32, height: 32 })))),
        VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "items", spacing: 0 }, Header({ height: 32 }, t("To do", 15, "semibold", { ...LEFT, minScale: 0.8 })), ITEMS.map(row))));
    }
    if (f === "extraWide") return HStack({ ...base, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL }, HStack({ align: "top", spacing: 16 }, hero(48), Spacer({ minLength: 0 }), ring(96)), Spacer({ minLength: 0 }), week(240)),
      VStack(FULL, grid(Math.floor((H - 40 - 16) / 3), 15)));
    if (f === "extraLarge") return VStack({ ...base, spacing: 16 },
      HStack({ align: "center", spacing: 16 }, hero(48), Spacer({ minLength: 0 }), ring(96)),
      VStack({ ...FULL, margin: { bottom: -4 } }, grid(Math.floor((H - 40 - 96 - 16 - 16) / 3), 17)));
    return VStack({ ...base, spacing: 16 }, hero(34), VStack({ ...FULL, margin: { bottom: -4 } }, grid(Math.floor((H - 40 - 61 - 16 - 16 + 4) / 3), 15)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const d = doneOf(ctx).length; return Gauge({ value: d, min: 0, max: ITEMS.length, valueLabel: d + "/" + ITEMS.length, label: "Done", style: "circularCapacity" }); },
    rectangular: ctx => { const d = doneOf(ctx), open = ITEMS.filter(x => !d.includes(x));
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text("Today's list", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(open.length ? "Next: " + open[0] : "All done", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: d.length, total: ITEMS.length })); },
    inline: ctx => { const left = ITEMS.length - doneOf(ctx).length; return Text(left ? "List: " + left + " left" : "List: all done"); },
  },
};
