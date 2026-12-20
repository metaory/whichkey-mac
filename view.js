/** View: fold, format, deck switch, and render the merged sheet. */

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
const arrows = (xs) => xs.every((x) => /^[←→↑↓]$/.test(x));
const span = (xs) => (range(xs) ? `${xs[0]}…${xs.at(-1)}` : xs.join(arrows(xs) ? "" : "/"));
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
const title = (g) => g.split("\u200b")[0];
const section = ([g, xs]) => `<section><h2>${esc(title(g))}</h2><dl>${rows(xs)}</dl></section>`;

let raw = {};
let page = 0;
let pages = [];

const spill = () =>
  [...document.querySelector("main").children].find((el) => {
    const dl = el.querySelector("dl");
    return dl.scrollHeight > dl.clientHeight + 2 || dl.scrollWidth > dl.clientWidth + 2;
  });

/** largest root font, from 1/60 of the width down to 1/150, where every card fits */
const grow = (px = innerWidth / 60) => {
  document.documentElement.style.fontSize = `${px}px`;
  fit();
  return spill() && px > innerWidth / 150 ? grow(px * 0.94) : px;
};

const draw = (groups) => {
  document.querySelector("main").innerHTML = Object.entries(groups).map(section).join("");
  grow();
  globalThis.webkit?.messageHandlers.fit.postMessage([innerWidth, innerHeight]);
};

const dots = () => {
  document.querySelector("footer").innerHTML = pages
    .map((_, i) => `<i${i === page ? ' class="on"' : ""}></i>`)
    .join("");
};

const show = () => {
  const groups = pages[page] ?? {};
  dots();
  draw(groups);
  const hot = spill();
  const key = hot && Object.keys(groups)[[...hot.parentElement.children].indexOf(hot)];
  const xs = groups[key];
  if (!xs || xs.length < 2) return;
  const mid = Math.ceil(xs.length / 2);
  pages[page] = {
    ...groups,
    [key]: xs.slice(0, mid),
    [`${title(key)}\u200b${Object.keys(groups).length}`]: xs.slice(mid),
  };
  show();
};

/** @param {{ symbolic?: object, userKeys?: object, skhd?: string, yabai?: string }} next */
const render = (next, reset = true) => {
  raw = next;
  pages = decks(raw);
  page = reset ? 0 : Math.min(page, pages.length - 1);
  show();
};

const cut = (cards) => {
  const total = cards.reduce((s, c) => s + c.weight, 0);
  const pick = cards.slice(1).reduce(
    (best, _, i) => {
      const n = i + 1;
      const sum = cards.slice(0, n).reduce((s, c) => s + c.weight, 0);
      return Math.abs(sum - total / 2) < Math.abs(best.sum - total / 2) ? { n, sum } : best;
    },
    { n: 1, sum: cards[0].weight },
  );
  return [cards.slice(0, pick.n), cards.slice(pick.n), pick.sum / total];
};

/** split the canvas by group weight so tiles reach every edge */
const slice = (cards, x, y, w, h, gap) => {
  if (cards.length < 2) return cards.map((c) => ({ el: c.el, x, y, w, h }));
  const [left, right, ratio] = cut(cards);
  const most = (xs, k) => Math.max(...xs.map((c) => c[k]));
  const [minL, minR, topL, topR] = [
    most(left, "minW"),
    most(right, "minW"),
    most(left, "minH"),
    most(right, "minH"),
  ];
  const canRow = w >= minL + minR + gap;
  if (canRow && (w >= h || h < topL + topR + gap)) {
    const lw = Math.min(w - gap - minR, Math.max(minL, (w - gap) * ratio));
    return [
      ...slice(left, x, y, lw, h, gap),
      ...slice(right, x + lw + gap, y, w - lw - gap, h, gap),
    ];
  }
  const lh = Math.min(h - gap - topR, Math.max(topL, (h - gap) * ratio));
  return [...slice(left, x, y, w, lh, gap), ...slice(right, x, y + lh + gap, w, h - lh - gap, gap)];
};

const fit = () => {
  const main = document.querySelector("main");
  const gap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.5;
  [...main.children].map((el) => Object.assign(el.style, { width: "max-content", height: "auto" }));
  const cards = [...main.children]
    .map((el) => {
      const { width, height } = el.getBoundingClientRect();
      return { el, minW: Math.ceil(width), minH: Math.ceil(height), weight: width * height };
    })
    .toSorted((a, b) => b.weight - a.weight);
  slice(cards, 0, 0, main.clientWidth, main.clientHeight, gap).map(({ el, x, y, w, h }) =>
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }),
  );
};

const onkey = (e) => {
  if (e.key === "Escape") return globalThis.webkit?.messageHandlers.hide.postMessage(0);
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  page = Math.max(0, Math.min(pages.length - 1, page + (e.key === "ArrowRight" ? 1 : -1)));
  show();
};

addEventListener("keydown", onkey);
addEventListener("resize", () => {
  pages = decks(raw);
  page = Math.min(page, pages.length - 1);
  show();
});
render({});
