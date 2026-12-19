<div align="center">
  <img src=".github/screenshot.jpg" alt="WhichKey showing keyboard shortcuts on macOS" height="80%" />
  <h1>WhichKey for macOS</h1>
  <p>Every shortcut on your Mac, one keypress away.</p>
</div>

Press `⌘⌥/` to open a panel of shortcuts on this Mac. Press `Esc` or click outside the panel to close it.

WhichKey lists shortcuts and never runs them. The first deck is daily bindings. Later decks list default macOS shortcuts. Bindings from [skhd](https://github.com/koekeishiya/skhd) and [yabai](https://github.com/koekeishiya/yabai) appear when those tools are installed.

## Install

macOS and [Homebrew](https://brew.sh/) are required. Install the Xcode Command Line Tools if they are missing:

```sh
xcode-select --install
```

```sh
brew tap metaory/whichkey-mac https://github.com/metaory/whichkey-mac
brew install metaory/whichkey-mac/whichkey
brew services start whichkey
```

WhichKey starts now and at login.

```sh
brew services stop whichkey
brew uninstall whichkey
```

## Use

| Keys    | Action                  |
| ------- | ----------------------- |
| `⌘⌥/`   | Open or close the panel |
| `←` `→` | Previous or next deck   |
| `Esc`   | Close the panel         |

Clicking outside the panel also closes it.

Later opens show the last sheet, then refresh. Reopen it after changing a shortcut if the refresh has not landed yet.

Each row shows its source. A red `!` marks a shortcut that replaced another binding. Hover the row to see the earlier binding.

## Develop

```sh
git clone https://github.com/metaory/whichkey-mac.git
cd whichkey-mac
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

Use one install method at a time. Stop the Homebrew service before `make run` or `make install`.

To build from `master` with Homebrew, add `--HEAD` to `brew install`.

## License

[MIT](LICENSE)
