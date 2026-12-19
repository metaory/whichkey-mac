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

/** post the packed sheet size, body padding and border included */
const fit = () => {
  const main = document.querySelector("main");
  const { left, height } = main.getBoundingClientRect();
  const right = Math.max(...[...main.children].map((e) => e.getBoundingClientRect().right));
  const s = getComputedStyle(document.body);
  const edge = 2 * (parseFloat(s.paddingTop) + parseFloat(s.borderTopWidth));
  globalThis.webkit?.messageHandlers.fit.postMessage([right - left + edge, height + edge]);
};

const close = (e) => e.key === "Escape" && globalThis.webkit?.messageHandlers.hide.postMessage(0);

addEventListener("keydown", close);

render({});
