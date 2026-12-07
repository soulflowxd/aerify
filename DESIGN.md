# Aerify design system

## Intent

Spotify's desktop app reimagined as a Windows 7 Aero program: emerald glass panels floating over a luminous green backdrop, glossy controls in the style of Windows Media Player 11, and album art as the main source of colour.

## Colour

`color.ini` is the source of truth. `user.css` reads it through `--spice-*` and `--spice-rgb-*` variables.

| Role | Aero | Use |
| --- | --- | --- |
| `main` | `#0B3A27` | Glass tint, menus |
| `card` | `#135238` | Tiles and cards |
| `player` | `#06241A` | Transport bar |
| `button` | `#2FCF6C` | Orbs, progress fill |
| `button-active` | `#5EE892` | Orb highlight, active states |
| `button-deep` | `#1A9A4A` | Orb body, pressed green |
| `button-rim` | `#00321A` | Orb rim and bottom shade |
| `shadow` | `#021209` | Text on green buttons |
| `misc` | `#9CF0C0` | Glows, selected borders |
| `backdrop-top` / `backdrop-mid` | `#1FAE63` / `#11733F` | Window backdrop gradient |
| `text` / `subtext` | `#FFFFFF` / `#C3E3CF` | Text |

`Aero Night` is a darker variant with the same roles. The tests check that text and subtext stay at 4.5:1 or better against `main`, `sidebar`, `player`, `selected-row` and glass composited over the bright backdrop, and that dark `shadow` text keeps 4.5:1 on `button` and `button-deep`.

## Materials

- **Backdrop:** a diagonal emerald gradient with soft light streaks and bokeh circles, fixed behind the whole window.
- **Glass panel:** tinted fill at 68% opacity with a faint top sheen and no backdrop blur (only the sticky page header blurs), 1px white border at 22% alpha, a bright inset top edge and a soft drop shadow. Radius 8px.
- **Tile:** the WMP split gloss, a bright upper half that breaks hard at 45%. Radius 4px; cards 6px.
- **Orb:** a green sphere with an elliptical white highlight on top, a soft glow at the bottom, a dark green rim and an outer glow. Used for back/forward, sidebar icons, chips that are on, card play buttons and the main play button.
- **Transport capsule:** a near-black glass pill with split gloss that holds the playback controls and progress bar. The play orb is 40px with a 2px dark ring and a 1px light ring, and stays inside the capsule.

## Layout

- Spotify's native window controls and layout grid stay in place. Panels sit 8px apart.
- The sidebar shortcut panel sits above the library. When the library is collapsed it becomes a column of icon orbs.
- The Home greeting sits at the top of Home's content, above the shortcut tiles (Spotify keeps the filter chips above it).

## Motion

Hover and press changes use short (120–160ms) ease-out transitions. Pressed controls scale to 0.97. Reduced motion removes transitions.

## Accessibility

- 2px light-green focus outline on every focusable element.
- Reduced transparency: solid panels, no blur, no backdrop image.
- Forced colours: system colours, no shadows or blur.
- The shortcut buttons have text labels (hidden visually only when collapsed) and `aria-current="page"` for the current page.
