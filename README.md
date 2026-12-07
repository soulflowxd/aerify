# Aerify

Aerify is a [Spicetify](https://spicetify.app) theme that gives the Spotify desktop app a Windows 7 Aero / Windows Media Player look: emerald glass panels over a bokeh backdrop, glossy green orbs for navigation and play, a Windows Media Player style transport capsule, and a shortcut panel at the top of the sidebar.

Spotify keeps its own navigation, playback and window controls. The theme repaints the window and adds a few read-only helpers.

## What it changes

- **Glass panels.** The library, main view and right panel become frosted emerald glass with bright top edges.
- **Sidebar shortcuts.** Home, Search, Your Library, Create playlist and Liked Songs appear as glossy buttons above your library. They use Spotify's own navigation, show which page you are on, and shrink to icons when the library is collapsed.
- **Greeting.** Home shows "Good morning / afternoon / evening" again, in Spotify's own language.
- **Transport.** Spotify's playback controls sit in a dark glass capsule with a large green play orb, a recessed progress track and a glossy handle.
- **Tiles and cards.** Home shortcuts, cards, chips and menus get beveled glass styling.
- **Accessibility.** Keyboard focus stays visible. Reduced motion turns off transitions. Reduced transparency switches to solid panels, and Windows high-contrast mode is respected.

## Install

1. Install [Spotify desktop and Spicetify](https://spicetify.app/docs/getting-started/).
2. Put this repository in your Spicetify `Themes` folder as `Aerify`:
   - Windows: `%appdata%\spicetify\Themes\Aerify`
   - macOS and Linux: `~/.config/spicetify/Themes/Aerify`
3. Turn the theme on:

   ```sh
   spicetify config current_theme Aerify color_scheme Aero
   spicetify config inject_css 1 replace_colors 1 inject_theme_js 1
   spicetify apply
   ```

Use `spicetify config color_scheme "Aero Night"` for a darker variant, then `spicetify apply` again.

If Spotify shows "Something went wrong" after a Spotify update, run `spicetify backup apply`.

## Compatibility

Aerify targets Spotify 1.3.x. That version hashes most of its class names, so the theme selects elements by stable IDs, `data-testid`, `data-encore-id` and ARIA labels, and `theme.js` adds `aerify-*` classes where Spotify offers nothing stable. A Spotify update can still move things; please open an issue with your Spotify version if something looks off.

## Development

- `color.ini`: colour schemes (`Aero`, `Aero Night`).
- `user.css`: all styling.
- `theme.js`: sidebar shortcuts, greeting and helper classes. It never changes playback and makes no network requests.
- `preview/index.html`: a mock page with Spotify's layout hooks for checking styles in a browser. Serve the repository root (for example `python -m http.server`) and open `/preview/`. The preview is a stand-in, not Spotify itself.

Run the checks with:

```sh
npm test
```

They cover the helper logic, colour contrast in both schemes, spacing values, required selectors, and the script's no-network/no-playback rule.

## Credits

The look is inspired by Windows 7 Aero, Windows Media Player 11 and [WMPotify](https://github.com/Ingan121/WMPotify) by Ingan121. Aerify's code is written from scratch and includes no WMPotify code or image assets.
