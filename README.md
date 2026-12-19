<div align="center">
    <img src=".github/screenshot.jpg" alt="demo" height="80%" />
    <h4>WhichKey for macOS</h4>
    <p>
      Every shortcut on your Mac, one keypress away
    </p>
  </div>

Press `⌘⌥/` and a panel lists the shortcuts on this Mac. Press `Esc`, or click outside the panel, to close it.

WhichKey is exclusive to macOS. The host is Swift with AppKit, Carbon hotkeys, and WKWebView.

WhichKey only displays shortcuts. It never runs them.

It works with or without [skhd](https://github.com/koekeishiya/skhd) and [yabai](https://github.com/koekeishiya/yabai). macOS shortcuts are always shown. skhd and yabai bindings are added only when their config files are on disk. Missing those tools changes nothing else: the hotkey, the panel, and the macOS list still work.

## Install

You need macOS and the Xcode Command Line Tools, which provide `swiftc`. skhd and yabai are not required.

```sh
xcode-select --install
```

Skip that if it reports the tools are already installed.

### With Homebrew

```sh
brew tap metaory/whichkey-mac https://github.com/metaory/whichkey-mac
brew install --HEAD metaory/whichkey-mac/whichkey
brew services start whichkey
```

That builds WhichKey and starts it at login. `--HEAD` is needed because there is no tagged release yet. If you installed it with `make install` before, run `make uninstall` first, or both copies grab the same hotkey.

Stop and remove it:

```sh
brew services stop whichkey
brew uninstall whichkey
```

### From a checkout

From this repo:

```sh
make install
```

That builds WhichKey, copies it to `~/Applications`, and starts it at login. The hotkey works immediately.

Remove the app and the login item:

```sh
make uninstall
```

## Run it once

```sh
make run
```

That builds and opens WhichKey in the current session. It does not copy the app to `~/Applications` and it does not start at login.

## Use

| Keys  | Action                                        |
| ----- | --------------------------------------------- |
| `⌘⌥/` | Open or close the panel                       |
| `Esc` | Close it. Clicking outside the panel does too |

Open it again after you change a shortcut. The sheet is read fresh every time, so you do not restart WhichKey.

Each row is marked with where it came from: `mac`, `skhd`, or `yabai`. A red `!` means that shortcut replaced another one. Hover it to see which.

The panel floats above other windows, including ones yabai has tiled.

## Where the keys come from

Nothing is cached. Each time the panel opens, WhichKey reads the current settings and builds the list in this order. A later source wins when two of them bind the same keys, and the panel keeps the one that was replaced.

1. **macOS.** The usual system shortcuts: Spotlight, screenshots, Mission Control, and common app keys.
2. **Your keyboard settings.** Changes and disabled shortcuts from System Settings > Keyboard > Keyboard Shortcuts replace that list.
3. **Menu shortcuts.** Custom shortcuts you assigned to menu commands.
4. **skhd.** Read from `~/.config/skhd/skhdrc`, or `~/.skhdrc` if that file is missing. A comment above a block becomes the group name. The command is turned into a label, so `yabai -m window --focus west` shows as "focus window west". No config file means this step adds nothing.
5. **yabai.** Read from `~/.config/yabai/yabairc`, or `~/.yabairc`. This adds the mouse modifier and the drag actions (`mouse_modifier`, `mouse_action1`, `mouse_action2`). No config file means this step adds nothing.

Rows that differ only by the key are folded into one. `⌥1` through `⌥9` become a single `⌥ 1…9` row. `H` `J` `K` `L` for west, south, north, and east become one row.

## Change the hotkey

The toggle is `⌘⌥/`. To use another combo, edit `hotkey` at the top of `main.swift`, then run `make install` again. Use `make run` instead if you have not installed it.

## License

[MIT](LICENSE)
