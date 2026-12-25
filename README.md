# Luminance

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/gallery/dusk.webp">
  <img alt="The gallery: grey glass controls on a painted wall at sunset, and the studio with its sliders." src="design/gallery/day.webp">
</picture>

Luminance is a design system of glass controls for Electron apps and web apps. It uses React.

The components come from [Glisse](https://glisse.kelvinzhang.ca), which has the MIT license. Luminance adds the tokens, `Daylight`, `Aura`, `Fluid`, a title bar for Electron, the guidelines and the gallery.

The controls are quiet: clear glass, warm greys, soft edges and flat type. The colour is behind them, on a painted wall in the last sun: dusty blue, mauve, peach and gold. The light reaches it through moving water. `Daylight` calculates that light on the graphics processor, from the laws of optics.

## Start

```sh
npm install
npm run dev    # the gallery in a browser
npm run app    # the gallery in an Electron window
```

## Use it in an app

```sh
npm install github:andyqioe/luminance
```

```tsx
import "luminance/styles.css";
import { Button, Daylight, TitleBar } from "luminance";

<Daylight>
  <TitleBar items={["spacer", <Button variant="filled">New note</Button>]} />
</Daylight>;
```

`Daylight` is the wall behind the window. Its [guidelines](src/components/surfaces/daylight/README.md) tell what it calculates and what you can change. The controls also work on a picture or on your own background.

In the main process of Electron, hide the native title bar. `electron/main.js` is a full example.

```js
new BrowserWindow({ titleBarStyle: "hidden", titleBarOverlay: { height: 52 } });
```

## Try other numbers

The gallery has a studio: a panel with a slider for each number of the wall, the light, the water, the glass, Fluid and Aura. It is on the right side, and the button in the title bar opens and closes it.

- The changes stay in your browser. **Reset all** shows the usual look, and a second press brings your numbers back.
- **Copy** gives the numbers that you changed, as text.

To keep them, put them into the code. Numbers of the wall are props of `Daylight`: `optics`, `strokes`, `pigments` and `lamp`. The names that start with `--` are CSS properties.

## Turn the refraction on or off

The edge of the glass bends and splits the light. This is on by default. The nearest `data-glisse-refraction` attribute controls it.

```ts
document.documentElement.setAttribute("data-glisse-refraction", "off");
```

The gallery has a switch for it in the title bar.

## Structure

```text
src/
  components/<group>/<component>/
    index.ts       what the package exports
    example.tsx    the example in the gallery and on the design system page
    README.md      the guidelines
  tokens/
    tokens.json    the source of all token values
    tokens.css     made from tokens.json
    base.css       page defaults
design/            brand book, pictures, and layout for the examples
gallery/           the app that shows all components
  studio/          the sliders for the numbers of the graphics
electron/          the window for the gallery
scripts/           builds for the tokens and for the design system page
```

| Group | Components |
| --- | --- |
| `surfaces` | Daylight, Fluid, Glass |
| `actions` | Button, ContextMenu, Menu |
| `choices` | Checkbox, Combobox, RadioGroup, SegmentedControl, Select, Switch |
| `numbers` | Slider, Stepper |
| `text` | Input, SearchField |
| `navigation` | ScrollArea, Sidebar, TabBar, Toolbar |
| `overlays` | Dialog, Modal, Sheet |
| `status` | Aura, Progress, Spinner |
| `window` | TitleBar |

## Change a token

1. Edit `src/tokens/tokens.json`.
2. Run `npm run tokens`.

`npm run tokens` stops if a token sets a Glisse property that does not exist.

## Add a component

1. Make the folder `src/components/<group>/<component>` with `index.ts`, `example.tsx` and `README.md`.
2. Add one export to `src/index.ts`.

The gallery and the design system page find the component from its folder.

## Commands

| Command | Result |
| --- | --- |
| `npm run tokens` | Makes `tokens.css` |
| `npm run typecheck` | Makes `tokens.css` and checks the types |
| `npm run build` | Makes the package in `dist` |
| `npm run design` | Makes the files of the design system page in `dist-design` |

## Decisions

- **Glisse is a dependency, not a copy.** The version is exact, because the tokens also set internal Glisse properties. Its springs are constants in its code. To change them, we must copy the source into this repository or change Glisse.
- **Names.** Variables and files use `snake_case`. React components use `PascalCase` and hooks start with `use`, because React needs this. Props keep their Glisse names.
- **WebGL 2 for the light.** It works in Electron and in all current browsers, and it needs no library. WebGPU is newer, and a browser or a driver can still be without it.
- **The wall and the glass are separate.** `Daylight` paints only the wall. Glisse makes the glass of the controls in the stylesheet, so they look the same on each background. An earlier version drew the glass on the graphics processor too. It is in commit `6210b9e`.
- **Pictures.** The backdrops are original. They are still pictures of a `Daylight`. The Glisse site uses Apple desktop pictures, which its license does not cover.
