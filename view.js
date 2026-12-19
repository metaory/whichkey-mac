/** View: fold, format and render the merged sheet. */

const head = (r) => r.label.split(" ").slice(0, -1).join(" ");
const tail = (r) => r.label.split(" ").at(-1);
const flat = (r) => `${r.src}${r.mods.join("")}${head(r)}`;
const SERIES = /^[HJKL1-9←→↑↓]$/;
const twin = (a, b) =>
  a && head(b) && SERIES.test(a.key) && SERIES.test(b.key) && flat(a) === flat(b);

/** fold rows differing only in a series key: h/j/k/l, 1..9, arrows */
const fold = (acc, r) => {
  const last = acc.at(-1);
  const merged = twin(last, r) && {
    ...last,
    keys: [...last.keys, r.key],
    args: [...last.args, tail(r)],
  };
  return merged
    ? [...acc.slice(0, -1), merged]
    : [...acc, { ...r, keys: [r.key], args: [tail(r)] }];
};

const range = (xs) => xs.length > 2 && xs.every((x, i) => +x === +xs[0] + i);
const span = (xs) => (range(xs) ? `${xs[0]}…${xs.at(-1)}` : xs.join("/"));
const label = (r) => (r.keys.length > 1 ? `${head(r)} ${span(r.args)}` : r.label);
const caps = (r) => [...r.mods, ...(range(r.keys) ? [span(r.keys)] : r.keys)];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
const kbds = (r) =>
  caps(r)
    .map((k) => `<kbd>${esc(k)}</kbd>`)
    .join("");
const shadow = (r) => (r.shadows ? ` class="shadow" title="overrides ${esc(r.shadows)}"` : "");
const row = (r) => `<dt>${kbds(r)}</dt><dd data-src="${r.src}"${shadow(r)}>${esc(label(r))}</dd>`;
const rows = (xs) => xs.reduce(fold, []).map(row).join("");
const section = ([g, xs]) => `<section><h2>${esc(g)}</h2><dl>${rows(xs)}</dl></section>`;

/** @param {{ symbolic?: object, userKeys?: object, skhd?: string, yabai?: string }} raw */
const render = (raw) => {
  const sheet = layers.reduce((m, f) => f(m, raw), new Map());
  const groups = Object.groupBy(sheet.values(), (r) => r.group);
  document.querySelector("main").innerHTML = Object.entries(groups).map(section).join("");
  fit();
};

/** lowest, then leftmost, free corner for card c within width W, holes included */
const slot = (gap, W) => (placed, c) => {
  const hit = (x, y) => (r) =>
    x < r.x + r.w + gap && r.x < x + c.w + gap && y < r.y + r.h + gap && r.y < y + c.h + gap;
  const xs = [0, W - c.w, ...placed.flatMap((r) => [r.x, r.x + r.w + gap, r.x + r.w - c.w])];
  const ys = [0, ...placed.map((r) => r.y + r.h + gap)];
  const [x, y] = xs
    .filter((x) => x >= 0 && x + c.w <= W)
    .flatMap((x) => ys.map((y) => [x, y]))
    .filter(([x, y]) => !placed.some(hit(x, y)))
    .reduce((a, b) => (b[1] < a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a));
  return [...placed, { ...c, x, y }];
};

const extent = (rs) => ({
  rs,
  w: Math.max(...rs.map((r) => r.x + r.w)),
  h: Math.max(...rs.map((r) => r.y + r.h)),
});

const ORDERS = [(c) => c.h, (c) => c.w, (c) => c.w * c.h];
const STEPS = 32;

/** try every order and width in the budget; smallest area that fits, else shortest */
const pack = (cards, gap, bw, bh) => {
  const min = Math.max(...cards.map((c) => c.w));
  const widths = Array.from(
    { length: STEPS + 1 },
    (_, i) => min + (Math.max(bw - min, 0) * i) / STEPS,
  );
  const cost = (p) => (p.h > bh ? 1e12 + p.h : p.w * p.h);
  return ORDERS.flatMap((k) => {
    const sorted = cards.toSorted((a, b) => k(b) - k(a));
    return widths.map((W) => extent(sorted.reduce(slot(gap, W), [])));
  }).reduce((a, b) => (cost(b) < cost(a) ? b : a));
};

/** pack the cards inside the viewport, then post the sheet size, body padding and border included */
const fit = () => {
  const main = document.querySelector("main");
  const s = getComputedStyle(document.body);
  const edge = 2 * (parseFloat(s.paddingTop) + parseFloat(s.borderTopWidth));
  const size = (el) => el.getBoundingClientRect();
  const cards = [...main.children].map((el) => ({
    el,
    w: Math.ceil(size(el).width),
    h: Math.ceil(size(el).height),
  }));
  const gap = parseFloat(getComputedStyle(main).rowGap);
  const { rs, w, h } = cards.length
    ? pack(cards, gap, innerWidth - edge, innerHeight - edge)
    : { rs: [], w: 0, h: 0 };
  rs.map(({ el, x, y }) => (el.style.translate = `${x}px ${y}px`));
  Object.assign(main.style, { width: `${w}px`, height: `${h}px` });
  globalThis.webkit?.messageHandlers.fit.postMessage([w + edge, h + edge]);
};

const close = (e) => e.key === "Escape" && globalThis.webkit?.messageHandlers.hide.postMessage(0);

addEventListener("keydown", close);

render({});
