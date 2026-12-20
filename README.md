<div align="center">
  <img src=".github/screenshot-1.jpg" alt="WhichKey showing keyboard shortcuts on macOS" height="80%" />
  <img src=".github/screenshot-2.jpg" alt="WhichKey showing keyboard shortcuts on macOS" height="80%" />
  <h1>WhichKey for macOS</h1>
  <p>Every shortcut on your Mac, one keypress away.</p>
</div>

Press `⌘⌥/` to open a panel of shortcuts on this Mac. Press `Esc` or click outside the panel to close it.

It lists daily bindings, default macOS shortcuts, and bindings from [skhd](https://github.com/koekeishiya/skhd) and [yabai](https://github.com/koekeishiya/yabai) when those tools are installed.

## How keys are collected

At runtime—not during installation—WhichKey gathers available keys on each launch and panel open:

1. macOS system shortcuts and the user's menu key equivalents.
2. skhd bindings, only when skhd and its config are available.
3. yabai controls, only when yabai is installed; settings are read from its config and live state when available.

Config lookup checks `$XDG_CONFIG_HOME`, then `~/.config`, then the home-directory config file. Missing tools or configs are skipped. Personal bindings stay on the user's machine; checked-in tables are generic macOS references. Reopen the panel to refresh after config edits.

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
