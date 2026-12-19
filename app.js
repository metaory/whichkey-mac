/** Source layers: raw config -> Map<combo, Row>. Globals read by view.js. */
/* oxlint-disable no-unused-vars */
/** @typedef {{ mods: string[], key: string, label: string, group: string, src: string, shadows?: string }} Row */

const id = (r) => `${r.mods.join("")}${r.key}`;
const mods = (s) => ORDER.filter((m) => s.includes(m));
const key = (k) => GLYPHS[k] ?? k.toUpperCase();
const alias = (t) => MODS[t.trim().replace(/^[lr](?=alt|cmd|ctrl|shift)/, "")] ?? "";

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
  key: KEYCODES[code] ?? key(String.fromCharCode(ascii)),
});

const macDefaults = (map) =>
  MAC.filter((r) => r[4] ?? true).reduce(
    (m, [, keys, label, group]) => put(m, { ...combo(keys), label, group, src: "mac" }),
    map,
  );

const symbolic = (map, { symbolic = {} }) =>
  MAC.filter(([s]) => symbolic[s]).reduce((m, [s, keys, label, group]) => {
    const { enabled, value } = symbolic[s];
    m.delete(id(combo(keys)));
    const at = value?.parameters ? decode(value.parameters) : combo(keys);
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

const VERBS = {
  space: "move to space",
  display: "move to display",
  toggle: "toggle",
  layout: "space layout",
};

/** 'yabai --restart-service; skhd --restart-service' -> 'restart yabai and skhd' */
const shell = (cmd) => {
  const svc = [...cmd.matchAll(/(\w+) --restart-service/g)].map(([, n]) => n);
  return svc.length ? `restart ${svc.join(" and ")}` : cmd.replace(/\S*\//g, "");
};

/** 'yabai -m window --focus west' -> 'focus window west' */
const infer = (cmd) => {
  const [, dom, verb, arg = ""] = cmd.match(/yabai -m (\w+) --([\w-]+)\s*(\S*)/) ?? [];
  return dom ? `${VERBS[verb] ?? `${verb} ${dom}`} ${arg.split(":")[0]}`.trim() : shell(cmd);
};

const LINE = /^\s*(?:[\w,]+\s*<\s*)?([^:#]+?)\s*:\s*(.+)$/;

/** nearest comment block above a binding names its group */
const skhd = (map, { skhd = "" }) =>
  skhd.split("\n").reduce(
    ([m, group, inNote], line) => {
      const note = line.match(/^\s*#\s*(.+)/)?.[1];
      if (note) return [m, inNote ? group : note.split(/[.(]/)[0].trim(), true];
      const [, keys, cmd] = line.match(LINE) ?? [];
      return [
        keys ? put(m, { ...combo(keys), label: infer(cmd), group, src: "skhd" }) : m,
        group,
        false,
      ];
    },
    [map, "skhd", false],
  )[0];

const MOUSE = [
  ["mouse_action1", "move", "drag"],
  ["mouse_action2", "resize", "right drag"],
  ["mouse_drop_action", "swap", "drop"],
];

const yabai = (map, { yabai = "" }) => {
  const cfg = (k) => yabai.match(new RegExp(`^\\s*${k}\\s+(\\w+)`, "m"))?.[1];
  const mouse = { mods: mods(MODS[cfg("mouse_modifier") ?? "fn"]), group: "Mouse", src: "yabai" };
  const act = (m, [k, def, key]) => put(m, { ...mouse, key, label: `${cfg(k) ?? def} window` });
  return yabai ? MOUSE.reduce(act, map) : map;
};

/** the app's own keys, hotkey as registered in main.swift */
const whichkey = (map, { hotkey = "cmd + alt - /" }) =>
  [
    [hotkey, "toggle cheatsheet"],
    ["escape", "close"],
  ].reduce(
    (m, [keys, label]) => put(m, { ...combo(keys), label, group: "WhichKey", src: "whichkey" }),
    map,
  );

/** progressive: each layer refines the sheet built so far */
const layers = [whichkey, macDefaults, symbolic, userKeys, skhd, yabai];
