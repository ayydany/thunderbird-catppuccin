# Thunderbird Catppuccin

Catppuccin Mocha Mauve for Thunderbird, with rounded shapes like Firefox's.

![Thunderbird with the theme and rounded tabs, search bar and message cards](assets/screenshot.png)

There are two add-ons, and Thunderbird keeps both up to date from this repository:

- **Theme** (`theme/`): the official Catppuccin theme, plus a colour it misses for the bar above the message list.
- **Tweaks** (`extension/`): colours for menus, message cards and the settings pages, which the theme can't fully reach, plus Firefox-style tabs and search bars and chip-style message buttons. They also show the [original sender of addy.io mail](#addyio-senders).

The tweaks also theme the popup and settings of [Quick Folder Move](https://addons.thunderbird.net/thunderbird/addon/quick-folder-move/), if you have it. An update to that extension could break its styles; tested with 3.3.0.

## addy.io senders

[addy.io](https://addy.io) replaces the sender's address when it forwards mail to you. The tweaks put the original sender back in the message header and show the alias next to it:

| | Without the tweaks | With the tweaks |
| --- | --- | --- |
| Name | Shop Team 'info at shop.example' | Shop Team |
| Address | alias@anonaddy.me | info@shop.example `via alias@anonaddy.me` |
| Reply to | alias+info=shop.example@anonaddy.me | Hidden |

When you reply, the address you write to reads `info@shop.example via alias@anonaddy.me` instead of the encoded one.

Only the displayed text changes, so replies still go through your alias. Reply-To stays visible if it points to someone other than the sender, and a name saved in your address book is kept. The message list doesn't change: its sender format is set in addy.io, under **Settings > General > Update Display From Format**.

### Use your own domain

Any sender can fake addy.io's headers, so the tweaks only trust them on known alias domains. `anonaddy.com`, `anonaddy.me` and `addymail.com` work out of the box. To add your own:

1. Open **Add-ons and Themes** and click the wrench next to **Catppuccin tweaks**.
2. Enter your alias domains, one per line, and save. Subdomains are included.
3. Open another message and come back to see the change.

Other mail looks the same as before, and other alias services aren't supported. To see the unchanged header, choose **View > Headers > All**.

## Install

1. Download [`theme.xpi`](dist/theme.xpi) and [`extension.xpi`](dist/extension.xpi).
2. In Thunderbird, open **Add-ons and Themes**, click the gear icon and choose **Install Add-on From File…**
3. Pick each file and confirm.

The theme uses the same add-on ID as the official one, so it replaces it. To undo everything, remove both add-ons.

Tested on Thunderbird 162 on Linux.

## Release a change

1. Edit the files in `theme/` or `extension/`.
2. Raise `version` in that folder's `manifest.json`.
3. Run `./build.py`.
4. Commit everything, including `dist/` and `updates.json`, on a branch and open a pull request. It can be merged once CI passes.

Once the change is on `main`, a workflow (`.github/workflows/release.yml`) publishes a GitHub release for each add-on with a new version, tagged `theme-vX.Y.Z` or `extension-vX.Y.Z`, with the `.xpi` attached. Installed copies don't use those releases: they update from `updates.json` and `dist/` on `main`.

Thunderbird checks for updates about once a day. To check right away, use **Check for Updates** in the gear menu. Updates only work while this repository is public, because Thunderbird downloads them without signing in.

## Support

If this helped you out, a coffee is always appreciated.

<a href="https://www.buymeacoffee.com/ayydany"><img src="https://raw.githubusercontent.com/ayydany/ayydany/main/assets/buy-me-a-coffee.svg" alt="Buy Me a Coffee" width="140" align="middle"></a> <a href="https://ko-fi.com/ayydany"><img src="https://storage.ko-fi.com/cdn/kofi5.png?v=6" alt="Buy Me a Coffee at ko-fi.com" width="140" align="middle"></a>

## Credits

- [Catppuccin](https://github.com/catppuccin/catppuccin) for the colour palette.
- [catppuccin/thunderbird](https://github.com/catppuccin/thunderbird) for the theme in `theme/`, based on commit [`575ab27`](https://github.com/catppuccin/thunderbird/commit/575ab27). It is MIT licensed, and its licence is in [`theme/LICENSE`](theme/LICENSE). The changes here are the `color_surface_base` colour, the version number and the update address.
- Mozilla Firefox for the shapes. No Firefox code is included.

This is a personal project and is not affiliated with Catppuccin or Mozilla.

Everything else is under the [MIT licence](LICENSE).
