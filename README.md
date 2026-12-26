# Luminance

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/gallery/dusk.webp">
  <img alt="The overview: grey glass controls on a painted wall at sunset, and the studio with its sliders." src="design/gallery/day.webp">
</picture>

Luminance is a design system of glass controls. It has two kits: one in React, for Electron apps and web apps, and one in [SwiftUI](swift/README.md), for iPhone, iPad and Mac. Each number of it is a token, so you can adjust all of it: the light, the water, the glass, the colours, the type and the space.

The React components come from [Glisse](https://glisse.kelvinzhang.ca), which has the MIT license. Luminance adds the tokens, `Daylight`, `Aura`, `Fluid`, a title bar for Electron, the guidelines and the gallery.

The controls are quiet: clear glass, warm greys, soft edges, and light type with much space around it. The colour is behind them, on a painted wall in the last sun: dusty blue, mauve, peach and gold. The light reaches it through moving water. `Daylight` calculates that light on the graphics processor, from the laws of optics.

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

`Daylight` is the wall behind the window. Its [guidelines](src/components/surfaces/daylight/README.md) tell what it calculates. The controls also work on a picture or on your own background.

In the main process of Electron, hide the native title bar. `electron/main.js` is a full example.

```js
new BrowserWindow({ titleBarStyle: "hidden", titleBarOverlay: { height: 52 } });
```

## Use it in a SwiftUI app

In Xcode, add the package `https://github.com/andyqioe/luminance` with the branch `main`.

```swift
import luminance

NotesView()
    .background { Daylight() }
    .use_luminance()
```

The SwiftUI kit has the same tokens and the same wall. Its glass is the Liquid Glass of the system. The [documentation of the kit](swift/README.md) has all of its components. To see them, open `swift/gallery/gallery.xcodeproj` and run it.

## Make it yours

A look is a set of values for the tokens. The usual one is the sunset. `pearl`, `blossom` and `citrus` are ready too:

```html
<html data-look="pearl">
```

The gallery has a studio for a look of your own. It has a slider or a colour for each token, and the page changes while you move it.

1. Select a look, and move the sliders. The colours, and the numbers of the light, are separate for the light theme and the dark theme.
2. Press **Copy styles**. You get the look as one stylesheet, with only the tokens that differ.
3. Save it in your app as `look.css`, and import it after `luminance/styles.css`. The SwiftUI kit reads the same file.

The studio keeps your numbers in the browser. **Reset** shows the look without them, and a second press brings them back.

You can also set a token for one part of the page. The wall, `Fluid` and `Aura` read their tokens from their own element.

```css
.prompt {
  --aura_voice_size: 20;
}
```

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
    looks.json     the other looks: only the values that differ
    tokens.css     made from tokens.json and looks.json
    look_css.ts    changes a look to a stylesheet
    base.css       page defaults
design/            brand book, pictures, and layout for the examples
gallery/           the app that shows the design system
  pages/           the overview, the tokens, and each component with its guidelines
  studio/          a slider or a colour for each token
electron/          the window for the gallery
scripts/           builds for the tokens and for the design system page
swift/             the SwiftUI kit, its tests and its gallery
Package.swift      lets Xcode find the SwiftUI kit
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

To change it for one app, use a look. To change it in the system:

1. Edit `src/tokens/tokens.json`, or `src/tokens/looks.json` for one of the other looks.
2. Run `npm run tokens`. It changes both kits.

`npm run tokens` stops if a token sets a Glisse property that does not exist, or if a look changes a token that does not exist.

A number that differs between the themes has two tokens. The name ends with `_day` for the light theme, and with `_dusk` for the dark theme.

## Add a component

1. Make the folder `src/components/<group>/<component>` with `index.ts`, `example.tsx` and `README.md`.
2. Add one export to `src/index.ts`.

The gallery and the design system page find the component from its folder.

## Commands

| Command | Result |
| --- | --- |
| `npm run tokens` | Makes `tokens.css`, and the Swift files with the same values |
| `npm run typecheck` | Makes the tokens and checks the types |
| `npm run build` | Makes the package in `dist` |
| `npm run design` | Makes the files of the design system page in `dist-design` |

## Decisions

- **Glisse is a dependency, not a copy.** The version is exact, because the tokens also set internal Glisse properties. Its springs are constants in its code. To change them, we must copy the source into this repository or change Glisse.
- **Numbers are CSS properties.** The code that paints the wall, `Fluid` and `Aura` reads its numbers from the stylesheet. So one stylesheet is a full design, and it works without a build.
- **Names.** Variables and files use `snake_case`. React components use `PascalCase` and hooks start with `use`, because React needs this. Props keep their Glisse names.
- **WebGL 2 for the light.** It works in Electron and in all current browsers, and it needs no library. WebGPU is newer, and a browser or a driver can still be without it.
- **The wall and the glass are separate.** `Daylight` paints only the wall. Glisse makes the glass of the controls in the stylesheet, so they look the same on each background. An earlier version drew the glass on the graphics processor too. It is in commit `6210b9e`.
- **Pictures.** The backdrops are original. They are still pictures of a `Daylight`. The Glisse site uses Apple desktop pictures, which its license does not cover.
