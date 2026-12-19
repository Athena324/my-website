// A checklist on a sticky note: tick items off from the Home Screen.
const ITEMS = ["Make bed", "Drink water", "Workout", "Read 20 min", "Tidy up", "Plan tomorrow"];

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const ACCENT = { light: "#7A5200", dark: "#FFD84D" }, TAPE = { light: "#F2D65C", dark: "#4A4218" };
const { t, second, main, round, box, gray, root: base } = system({ ground: { light: "#FFF1A6", dark: "#24210F" }, well: { light: "#FFF8D1", dark: "#34301A" }, ink: { light: "#2E2810", dark: "#FBF3CF" }, gray: { light: "#2E2810BF", dark: "#FBF3CFB3" }, accent: ACCENT });
const ink = opacity => ({ color: base.color, opacity }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };

widget = {
  layout: 2,
  initialState: { done: [] },   // in the order of the taps, so that undo knows the last one
  leftOut: { medium: ["undo"], large: ["undo"], extraLarge: ["undo"] },   // there a second tap on the row takes it back
  actions: {
    toggle(ctx, a) { const d = ctx.state.done; ctx.state.done = d.includes(a.name) ? d.filter(n => n !== a.name) : [...d, a.name]; },
    undo(ctx) { ctx.state.done = ctx.state.done.slice(0, -1); },
    reset(ctx) { ctx.state.done = []; },
  },
  render(ctx) {
    const H = ctx.height, f = ctx.family, done = ctx.state.done.filter(n => ITEMS.includes(n)), open = ITEMS.filter(n => !done.includes(n)), left = open.length;
    const root = { ...base, align: "leading", spacing: 0 };
    const label = left ? "Checklist" : "All done";
    // The motif: the count sits on a strip of tape, the note's marks fill as items are ticked.
    const n = ITEMS.length;
    const tape = font => t(left ? left + " left" : "Done", font, "bold", { contentTransition: "numericText", accentable: true, background: TAPE, cornerRadius: 4, padding: { horizontal: 12, vertical: 4 }, margin: { leading: -4 } });
    const head = font => VStack({ align: "leading", spacing: 4 }, second(label, 15), tape(font));
    const marks = w => Dots({ data: ITEMS.map(x => (done.includes(x) ? 1 : 0)), columns: n, gap: 0.4, color: ACCENT, empty: ink(0.18), width: w, label: done.length + " of " + n + " done" });
    const ring = d => ZStack({ width: d, height: d, label: done.length + " of " + n + " done" },
      Circle({ stroke: ink(0.15), lineWidth: 12 }),
      Circle({ stroke: ACCENT, lineWidth: 12, lineCap: "round", trim: [0, done.length / n], rotation: -90 }),
      t(done.length + "/" + n, 20, "bold", { contentTransition: "numericText" }));
    const tick = (on, name) => Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", label: (on ? "Done, " : "Not done, ") + name, font: 20, color: on ? ACCENT : ink(0.6) });
    const row = h => name => { const on = done.includes(name);
      return Button({ action: "toggle", args: { name } }, HStack({ spacing: 12, height: h, maxWidth: "infinity" }, tick(on, name), on ? second(name, 15, { ...LEFT, color: ink(0.5) }) : t(name, 15, "semibold", LEFT))); };
    const resetIcon = round("arrow-counter-clockwise", "Start over", "reset", undefined, { hidden: !done.length });
    const title = left === n ? "To do" : left ? done.length + " of " + n + " done" : "All done";
    const list = (h, hh = 40) => List({ id: "items", spacing: 0 }, Header({ height: hh }, t(title, 17, "semibold", { ...LEFT, minScale: 0.8 }), resetIcon), ITEMS.map(row(h)));

    if (f === "small") {
      const undo = Button({ action: "undo", hidden: !done.length }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: gray, width: 32, height: 32 }));
      return VStack(root, HStack({ spacing: 0, height: 32, margin: { top: -4, trailing: -4 } }, second(label, 15, LEFT), undo),
        tape(28), Spacer({ minLength: 0 }),
        left ? Button({ action: "toggle", args: { name: open[0] } }, box({ height: 40, padding: { horizontal: 12, vertical: 0 }, ...WIDE }, HStack({ spacing: 6 }, tick(false, open[0]), t(open[0], 13, "semibold", { lineLimit: 2, padding: { trailing: 4 }, ...LEFT }))))
             : main("Reset", "reset", undefined, { ...WIDE, icon: "arrow-counter-clockwise" }));
    }
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 0, width: 128, maxHeight: "infinity" }, head(28), Spacer({ minLength: 0 }), HStack({ spacing: 8, margin: { bottom: -4 } }, marks(80), resetIcon)),
      VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "items", spacing: 0 }, Header({ height: 32 }, t("To do", 15, "semibold", { ...LEFT, minScale: 0.8 })), ITEMS.map(row((H - 64) / 3)))));
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 0, ...FULL }, head(48), Spacer({ minLength: 0 }), HStack({ spacing: 20 }, ring(120), VStack({ align: "leading", spacing: 8 }, second(done.length + " of " + n + " done", 15), marks(140)))),
      VStack({ ...FULL, margin: { vertical: -4 } }, list((H - 40 - 40) / n)));
    const xl = f === "extraLarge";
    const hero = HStack({ align: "bottom", spacing: 16 }, head(xl ? 48 : 34), Spacer({ minLength: 0 }), xl ? null : marks(96));
    if (xl) return VStack(root, hero, VStack({ height: 16 }), HStack({ align: "top", spacing: 16, ...FULL, margin: { bottom: -4 } },
      VStack(FULL, list(56)), VStack({ spacing: 12, padding: { top: 48 } }, ring(116), marks(110))));
    return VStack(root, hero, VStack({ height: 8 }), VStack({ ...FULL, margin: { bottom: -4 } }, list((H - 40 - 80 - 8 - 40) / n)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const d = ctx.state.done.filter(n => ITEMS.includes(n)).length; return Gauge({ value: d, min: 0, max: ITEMS.length, valueLabel: d + "/" + ITEMS.length, label: "Done", style: "circularCapacity" }); },
    rectangular: ctx => { const d = ctx.state.done.filter(n => ITEMS.includes(n)), open = ITEMS.filter(n => !d.includes(n));
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text("Checklist", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(open.length ? "Next: " + open[0] : "All done", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: d.length, total: ITEMS.length })); },
    inline: ctx => { const left = ITEMS.length - ctx.state.done.filter(n => ITEMS.includes(n)).length; return Text(left ? "Checklist: " + left + " left" : "Checklist: all done"); },
  },
};
