# Aerify contributor instructions

## Project

Aerify is a Spicetify theme that styles Spotify's desktop app as Windows 7 Aero / Windows Media Player: emerald glass, bokeh backdrop, glossy green orbs and a WMP transport capsule. `color.ini` holds the schemes, `user.css` all styling, and `theme.js` the sidebar shortcut panel, Home greeting and `aerify-*` helper classes. See `DESIGN.md` for the visual rules.

## Rules

- Keep Spotify's navigation, playback and native window controls. Do not draw a fake title bar or window frame.
- Spotify 1.3.x hashes most class names. Select by IDs (`#global-nav-bar`, `#Desktop_LeftSidebar_Id`, `#Desktop_PanelContainer_Id`), `data-testid`, `data-encore-id`, ARIA, or an `aerify-*` class added by `theme.js`. Never use hashed classes; the tests reject them.
- Some `data-testid` attributes are stripped in Spicetify-patched builds (for example the back/forward buttons). Find those elements in `theme.js` through Spotify's locale strings (`Spicetify.Locale.get`) and tag them.
- `theme.js` must never start, pause or change playback, use storage, or make network requests.
- Spacing (padding, margin, gap) uses 0, 4 or multiples of 8 px.
- Keep visible focus, reduced-motion, reduced-transparency and forced-colors support.
- Do not copy WMPotify code or image assets. It is a visual reference only.

## Testing

- `npm test` runs the Node test suite (no dependencies).
- `preview/index.html` is a mock of Spotify's layout hooks for visual checks; serve the repo root and open `/preview/`. Say clearly that it is a mock when reporting.
- `spicetify apply` installs the theme. Check the real Spotify window before calling a visual change done, and say which parts were only checked in the preview.
- Do not start or pause music to test the theme. Preserve the user's Spicetify configuration.

## Publishing

- The repository is `github.com/soulflowxd/aerify`. Push only when the owner asks.
