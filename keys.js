/** Static tables: modifier aliases, key glyphs, macOS defaults. Globals read by app.js. */
/* oxlint-disable no-unused-vars */

const MODS = {
  fn: "fn",
  ctrl: "⌃",
  control: "⌃",
  alt: "⌥",
  opt: "⌥",
  option: "⌥",
  shift: "⇧",
  cmd: "⌘",
  command: "⌘",
  hyper: "⌃⌥⇧⌘",
  meh: "⌃⌥⇧",
};

const ORDER = ["fn", "⌃", "⌥", "⇧", "⌘"];

const GLYPHS = {
  return: "↩",
  enter: "↩",
  tab: "⇥",
  space: "␣",
  " ": "␣",
  backspace: "⌫",
  delete: "⌦",
  escape: "⎋",
  left: "←",
  right: "→",
  up: "↑",
  down: "↓",
  home: "↖",
  end: "↘",
  pageup: "⇞",
  pagedown: "⇟",
  grave: "`",
};

/** macOS virtual keycodes for non-printable keys */
const KEYCODES = {
  36: "↩",
  48: "⇥",
  49: "␣",
  51: "⌫",
  53: "⎋",
  117: "⌦",
  123: "←",
  124: "→",
  125: "↓",
  126: "↑",
  122: "F1",
  120: "F2",
  99: "F3",
  118: "F4",
  96: "F5",
  97: "F6",
  98: "F7",
  100: "F8",
  101: "F9",
  109: "F10",
  103: "F11",
  111: "F12",
};

/** symbolic hotkey modifier bits */
const BITS = [
  [1 << 17, "⇧"],
  [1 << 18, "⌃"],
  [1 << 19, "⌥"],
  [1 << 20, "⌘"],
];

/** [symbolic id | null, keys, label, group, enabled by default] */
const MAC = [
  [64, "cmd - space", "Spotlight", "System"],
  [65, "cmd + alt - space", "Finder search window", "System"],
  [60, "ctrl - space", "Previous input source", "System"],
  [61, "ctrl + alt - space", "Next input source", "System"],
  [98, "cmd + shift - /", "Help menu", "System"],
  [52, "cmd + alt - d", "Toggle Dock hiding", "System"],
  [null, "ctrl + cmd - q", "Lock screen", "System"],
  [null, "cmd + alt - escape", "Force quit", "System"],
  [28, "cmd + shift - 3", "Screenshot screen", "Screenshots"],
  [29, "ctrl + cmd + shift - 3", "Screenshot screen to clipboard", "Screenshots"],
  [30, "cmd + shift - 4", "Screenshot area", "Screenshots"],
  [31, "ctrl + cmd + shift - 4", "Screenshot area to clipboard", "Screenshots"],
  [184, "cmd + shift - 5", "Screenshot and recording options", "Screenshots"],
  [32, "ctrl - up", "Mission Control", "Spaces"],
  [33, "ctrl - down", "App windows", "Spaces"],
  [36, "f11", "Show desktop", "Spaces"],
  [79, "ctrl - left", "Space left", "Spaces"],
  [81, "ctrl - right", "Space right", "Spaces"],
  [80, "ctrl + shift - left", "Move window a space left", "Spaces"],
  [82, "ctrl + shift - right", "Move window a space right", "Spaces"],
  ...Array.from({ length: 9 }, (_, i) => [
    118 + i,
    `ctrl - ${i + 1}`,
    `Desktop ${i + 1}`,
    "Spaces",
    false,
  ]),
  [null, "cmd - tab", "Switch app", "Apps"],
  [null, "cmd - grave", "Cycle app windows", "Apps"],
  [null, "cmd - h", "Hide app", "Apps"],
  [null, "cmd + alt - h", "Hide others", "Apps"],
  [null, "cmd - m", "Minimize", "Apps"],
  [null, "cmd - w", "Close window", "Apps"],
  [null, "cmd - q", "Quit app", "Apps"],
  [null, "cmd - ,", "Settings", "Apps"],
];
