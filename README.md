<div align="center">
  <img src=".github/screenshot-1.jpg" alt="WhichKey showing keyboard shortcuts on macOS" height="80%" />
  <img src=".github/screenshot-2.jpg" alt="WhichKey showing keyboard shortcuts on macOS" height="80%" />
  <h1>WhichKey for macOS</h1>
  <p>Every shortcut on your Mac, one keypress away.</p>
</div>

Press `⌘⌥/` to open a panel of shortcuts on this Mac. Press `Esc` or click outside the panel to close it.

It lists daily bindings, default macOS shortcuts, and bindings from [skhd](https://github.com/koekeishiya/skhd) and [yabai](https://github.com/koekeishiya/yabai) when those tools are installed.

WhichKey reads the active `skhdrc` and `yabairc` files when it opens, so custom window focus, layout, resize, and Space bindings appear in the panel without maintaining a second shortcut list. Reopen the panel after editing the config to refresh the displayed shortcuts.

## Install

WhichKey needs macOS, [Homebrew](https://brew.sh/), and the Xcode Command Line Tools:

```sh
xcode-select --install
```

```sh
brew install metaory/tap/whichkey-mac
brew services start whichkey-mac
```

WhichKey starts now and at login.

```sh
brew services stop whichkey-mac
brew uninstall whichkey-mac
```

## Use

| Keys    | Action                  |
| ------- | ----------------------- |
| `⌘⌥/`   | Open or close the panel |
| `←` `→` | Previous or next deck   |
| `Esc`   | Close the panel         |

Each row shows its source. A red `!` marks a shortcut that replaced another binding. Hover the row to see the earlier binding.

Reopen the panel after you change a shortcut if the list has not refreshed yet.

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

To change the toggle, edit `hotkey` at the top of `main.swift` and build again.

Use one install method at a time. Stop the Homebrew service before `make run` or `make install`.

To build from `master` with Homebrew, run `brew install --HEAD metaory/tap/whichkey-mac`.

## License

[MIT](LICENSE)
