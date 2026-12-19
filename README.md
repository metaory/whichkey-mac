<div align="center">
  <img src=".github/screenshot.jpg" alt="WhichKey showing keyboard shortcuts on macOS" height="80%" />
  <h1>WhichKey for macOS</h1>
  <p>Every shortcut on your Mac, one keypress away.</p>
</div>

Press `⌘⌥/` to open a panel of shortcuts on this Mac. Press `Esc` or click outside the panel to close it.

WhichKey is a macOS app built with Swift, AppKit, Carbon hotkeys, and WKWebView. It displays shortcuts and never runs their actions. macOS shortcuts are always listed. Bindings from [skhd](https://github.com/koekeishiya/skhd) and [yabai](https://github.com/koekeishiya/yabai) appear when their configuration files are present.

## Installation

### Requirements

- macOS
- Xcode Command Line Tools, which provide `swiftc`
- [Homebrew](https://brew.sh/), for the Homebrew install path

```sh
xcode-select --install
```

`skhd` and `yabai` are optional.

### Homebrew

The formula builds the latest release. Add `--HEAD` to build from `master`. The two-argument tap is required because the repository is not named `homebrew-whichkey-mac`.

```sh
brew tap metaory/whichkey-mac https://github.com/metaory/whichkey-mac
brew install metaory/whichkey-mac/whichkey
brew services start whichkey
```

The service starts WhichKey and keeps it running. Stop and remove it with:

```sh
brew services stop whichkey
brew uninstall whichkey
```

### Checkout

```sh
git clone https://github.com/metaory/whichkey-mac.git
cd whichkey-mac
make install
```

`make install` builds the app, copies it to `~/Applications/WhichKey.app`, and registers a LaunchAgent that starts it now and at login.

```sh
make uninstall
```

Use one install method at a time. Homebrew and `make install` both register the same global hotkey.

### Run without installing

```sh
make run
```

This builds `WhichKey.app` in the checkout and opens it for the current session. It does not copy the app to `~/Applications` or start it at login. `make` builds the bundle without opening it.

Stop any installed copy first. `make run` kills a running `whichkey` process, and a Homebrew service with keep-alive starts it again.

## Use

| Keys  | Action                  |
| ----- | ----------------------- |
| `⌘⌥/` | Open or close the panel |
| `Esc` | Close the panel         |

Clicking outside the panel also closes it.

The panel reads shortcuts each time it opens. Reopen it after changing a shortcut or a supported config file.

Rows show their source: `whichkey`, `mac`, `skhd`, or `yabai`. A red `!` marks a shortcut that replaced another binding. Hover the row to see the earlier binding. The panel floats above other windows, including windows tiled by yabai.

## Shortcut sources

Each time the panel opens, WhichKey builds the sheet in this order. A later source wins when two bind the same keys, and the replaced row stays available as a hover note.

1. **WhichKey.** The toggle hotkey and `Esc`.
2. **macOS defaults.** Common system, screenshot, Mission Control, and app shortcuts from `keys.js`.
3. **Keyboard settings.** Enabled, disabled, and customized system shortcuts from System Settings > Keyboard > Keyboard Shortcuts.
4. **Menu shortcuts.** Custom shortcuts assigned to menu commands.
5. **skhd.** Bindings from `~/.config/skhd/skhdrc`, or `~/.skhdrc` if that file is missing. A comment block above a binding names its group. Commands are shortened into labels where possible.
6. **yabai.** `mouse_modifier`, `mouse_action1`, and `mouse_action2` from `~/.config/yabai/yabairc`, or `~/.yabairc`. Keyboard bindings for yabai come from skhd.

Missing optional files add no rows. Related rows fold together: `⌥1` through `⌥9` can appear as `⌥ 1…9`, and west/south/north/east actions on `H`, `J`, `K`, and `L` can share a row.

## Develop

```sh
make          # Build WhichKey.app in the checkout
make run      # Build and open it in the current session
make install  # Build, copy to ~/Applications, and start at login
make clean    # Remove the generated WhichKey.app from the checkout
make uninstall # Remove the installed app and its LaunchAgent
```

`swiftc` compiles the Swift host. The web files are copied into the app bundle.

- `keys.js`: modifier glyphs and built-in macOS shortcuts
- `app.js`: source layers that turn the payload into rows
- `view.js`: grouping, folding, and rendering
- `style.css`: panel presentation
- `main.swift`: hotkey, payload, and panel

To change the toggle, edit `hotkey` at the top of `main.swift` and build again. The sheet lists that same combo.

## License

[MIT](LICENSE)
