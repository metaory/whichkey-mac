/** Source layers: raw config -> Map<combo, Row> or deck rows. Globals read by view.js. */
/* oxlint-disable no-unused-vars */
/** @typedef {{ mods: string[], key: string, label: string, group: string, src: string, shadows?: string }} Row */

const id = (r) => `${r.mods.join("")}${r.key}`;
const mods = (s) => ORDER.filter((m) => s.includes(m));
const alias = (t) => MODS[t.trim().replace(/^[lr](?=alt|cmd|ctrl|shift)/, "")] ?? "";
const hex = (k) => (/^0x[\da-f]+$/i.test(k) ? Number(k) : NaN);
const key = (k) => GLYPHS[k] ?? KEYCODES[hex(k)] ?? KEYCODES[k] ?? String(k).toUpperCase();

/** 'cmd + shift - 3' -> { mods, key } */
const combo = (s) => {
  const [k, m = ""] = s
    .trim()
    .split(/\s+-\s+/)
    .reverse();
  return { mods: mods(m.split("+").map(alias).join("")), key: key(k) };
};

/** later layers win, remembering what they override */
const put = (map, row) => {
  const prev = map.get(id(row));
  return map.set(id(row), {
    ...row,
    shadows: prev && prev.src !== row.src ? `${prev.label} (${prev.src})` : undefined,
  });
};

const decode = ([ascii, code, bits]) => ({
  mods: mods(
    BITS.filter(([b]) => bits & b)
      .map(([, g]) => g)
      .join(""),
  ),
  key: KEYCODES[code] ?? key(String.fromCharCode(ascii === 65535 ? 0 : ascii)),
});

const rowOf = ([, keys, label, group], src = "mac") => ({ ...combo(keys), label, group, src });

const macDefaults = (map, table = MAC) =>
  table.filter((r) => r[4] ?? true).reduce((m, r) => put(m, rowOf(r)), map);

const symbolicOn = (map, table, symbolic = {}) =>
  table
    .filter(([s]) => s != null && symbolic[s])
    .reduce((m, [s, keys, label, group]) => {
      const { enabled, value } = symbolic[s];
      m.delete(id(combo(keys)));
      const at =
        value?.parameters && value.parameters[1] !== 65535 ? decode(value.parameters) : combo(keys);
      return enabled ? put(m, { ...at, label, group, src: "mac" }) : m;
    }, map);

const UK = { "@": "⌘", "~": "⌥", "^": "⌃", $: "⇧" };

const userKeys = (map, { userKeys = {} }) =>
  Object.entries(userKeys).reduce(
    (m, [label, s]) =>
      put(m, {
        mods: mods([...s].map((c) => UK[c] ?? "").join("")),
        key: key(s.replace(/^[@~^$]+/, "")),
        label,
        group: "Menus",
        src: "mac",
      }),
    map,
  );

const VERBS = { space: "move", display: "move display" };

const DIRS = {
  west: "←",
  east: "→",
  north: "↑",
  south: "↓",
  left: "←",
  right: "→",
  top: "↑",
  bottom: "↓",
};

const dir = (a) => DIRS[a] ?? a;

const TOGGLE = { "zoom-fullscreen": "zoom full" };

const shell = (cmd) => {
  const svc = [...cmd.matchAll(/(\w+) --restart-service/g)].map(([, n]) => n);
  const name = cmd.replace(/\S*\//g, "").replace(/\s+/g, " ").trim();
  if (svc.length) return `restart ${svc.join(" ")}`;
  return name.includes(" ") ? name : `open ${name}`;
};

/** 'yabai -m window --focus west' -> 'focus ←' */
const infer = (cmd) => {
  const [, dom, verb, arg = ""] = cmd.match(/yabai -m (\w+) --([\w-]+)\s*(\S*)/) ?? [];
  if (!dom) return shell(cmd);
  if (verb === "toggle") return TOGGLE[arg] ?? arg.replaceAll("-", " ");
  if (verb === "layout") return `layout ${arg}`;
  if (verb === "resize") {
    const [side, ...delta] = arg.split(":");
    const px = delta.map(Number).map(Math.abs).find(Boolean);
    return ["resize", px, dir(side)].filter(Boolean).join(" ");
  }
  return `${VERBS[verb] ?? verb} ${dir(arg.split(":")[0])}`.trim();
};

const FILLER = /\b(?:a|an|the|its|current|new|to|through|into|in|of|on)\s+/gi;

/** '# Move a window through the BSP tree without swapping...' -> 'Move window BSP tree' */
const brief = (note) =>
  note
    .split(/[.(]|\s(?:and|with|without|after|using|for)\s/)[0]
    .replace(FILLER, "")
    .trim();

const join = (text) => text.replace(/\\\n/g, " ");
const LINE = /^\s*(?:([\w,]+)\s*<\s*)?(.+?)\s*(?:->\s*)?(?::\s*(.+)|;\s*(\S+))\s*$/;

/** nearest comment block above a binding names its group */
const skhd = (map, { hasSkhd, skhd = "" }) =>
  hasSkhd && skhd
    ? join(skhd)
        .split("\n")
        .reduce(
          ([m, group, inNote], line) => {
            if (/^\s*\./.test(line) || /^\s*$/.test(line)) return [m, group, false];
            const note = line.match(/^\s*#\s*(.+)/)?.[1];
            if (note) return [m, inNote ? group : brief(note), true];
            const [, mode, keys, cmd, next] = line.match(LINE) ?? [];
            const label = next
              ? `mode ${next}`
              : infer((cmd ?? "").replace(/\[.*$/, "").trim() || "app bind");
            const chord = keys?.replace(/\s*\[[\s\S]*$/, "").trim();
            return [
              chord ? put(m, { ...combo(chord), label, group: mode || group, src: "skhd" }) : m,
              group,
              false,
            ];
          },
          [map, "skhd", false],
        )[0]
    : map;

const MOUSE = [
  ["mouse_action1", "move", "drag"],
  ["mouse_action2", "resize", "right drag"],
  ["mouse_drop_action", "swap", "drop"],
];

const yabaiCfg = (text, live, k) =>
  live[k] || text.match(new RegExp(`(?:^|\\s)${k}\\s+(\\w+)`, "m"))?.[1];

const yabai = (map, { hasYabai, yabai = "", yabaiLive = {} }) => {
  const cfg = (k, d) => yabaiCfg(yabai, yabaiLive, k) ?? d;
  const mouse = {
    mods: mods(MODS[cfg("mouse_modifier", "fn")] ?? "fn"),
    group: "Mouse",
    src: "yabai",
  };
  const act = (m, [k, def, cap]) => put(m, { ...mouse, key: cap, label: cfg(k, def) });
  return hasYabai ? MOUSE.reduce(act, map) : map;
};

const whichkey = (map, { hotkey = "cmd + alt - /" }) =>
  [
    [hotkey, "toggle"],
    ["escape", "close"],
    ["left", "prev"],
    ["right", "next"],
  ].reduce(
    (m, [keys, label]) => put(m, { ...combo(keys), label, group: "WhichKey", src: "whichkey" }),
    map,
  );

const layers = [
  whichkey,
  (m) => macDefaults(m, MAC),
  (m, raw) => symbolicOn(m, MAC, raw.symbolic),
  userKeys,
  skhd,
  yabai,
];

/** catalog decks keep one row per group, so the same combo can appear in Finder and Text */
const catalog = (raw) => {
  const rows = MORE.map((r) => rowOf(r));
  const tuned = MORE.filter(([s]) => s != null && raw.symbolic?.[s]).reduce(
    (xs, [s, keys, label, group]) => {
      const { enabled, value } = raw.symbolic[s];
      const at =
        value?.parameters && value.parameters[1] !== 65535 ? decode(value.parameters) : combo(keys);
      return [
        ...xs.filter((r) => !(r.label === label && r.group === group)),
        ...(enabled ? [{ ...at, label, group, src: "mac" }] : []),
      ];
    },
    rows.filter((r) => MORE.find((x) => x[2] === r.label && x[3] === r.group)?.[4] ?? true),
  );
  return Object.groupBy(tuned, (r) => r.group);
};

const daily = (raw) =>
  Object.groupBy(layers.reduce((m, f) => f(m, raw), new Map()).values(), (r) => r.group);
const decks = (raw = {}) => [daily(raw), catalog(raw)];
