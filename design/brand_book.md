Luminance is a set of glass controls for Electron apps and web apps. It looks like opal glass on a painted wall, in the sun of the late morning: pale colours, soft strokes, and light that bends. Use this book to select a component and a token before you write a style of your own.

## Principles

- **Content first.** Glass is for controls and navigation. Put them above the content, not in the content.
- **One sun.** Put one `Daylight` around the window. It lights all the glass in it from the same side, and each control throws light and shadow on the wall. Do not draw a highlight, a glow or a shadow of your own.
- **Light makes the colour.** Glass is white or clear. The pinks, the mints and the oranges come from light that splits in it, and from the wall behind it. Do not give a pane a colour of its own.
- **Pale and light.** Large areas are pale and almost grey: a lilac grey in the shade, and a cream in the sun. Strong colour is only where light turns into shade, and there it is coral or orange.
- **No burnt white.** The brightest line of light stays below pure white, and the paint shows through it.
- **One warm action.** Apricot is the colour of the sun. Fill one button in a view with `lg-fill`. All other buttons stay clear.
- **Soft edges.** Separate surfaces with light, blur and tone. Do not add an outline.
- **Tokens before styles.** Change a token to change the look. Do not write a rule that overrides a component.

## Text

- Write short, direct sentences. Speak to the reader as "you".
- Start a button label with a verb: "New note", "Delete", "Copy link".
- Use sentence case: "New project", not "New Project".
- Put an ellipsis on a command that needs more input: "Print…".
- In a dialog, ask the question in the title and give the result in the description: "Delete “Notes”?", "You cannot undo this action."
- Do not use emoji.

## Colour

- Set text and icons in `lg-foreground`. It is a plum ink, not black. Set secondary text in `lg-muted`.
- Use `lg-fill` only for the primary action, the slider and the progress bar. It is too light for text. The label on it is `fill-ink`.
- Use `lg-destructive` only for an action that deletes data. Always add a verb, because colour alone is not sufficient.
- Use `lg-on` only for a switch, a checkbox or a radio button that is on. The thumb or the mark also shows the state.
- Use the six `light-` colours only for light, as in an `Aura` or at the edge of the glass. Do not use them for text, a fill, an icon or a chart.
- Use `light-sun` only where the glass brings sunlight together: the bottom right corner of a pane, or one short part of an `Aura`. Do not use it for text, a fill, an icon, a chart or a warning.
- Use `lg-surface` for a panel that holds a form. It is almost opaque, so text stays clear on it.
- Each colour has a light value and a dark value. The system appearance selects the value. To force one, set `data-theme="light"` or `data-theme="dark"` on an element.

Tokens with the note "Internal to Glisse" can change when Glisse changes. Change them only when a token without the note is not sufficient.

### Contrast

Text stays dark on light and light on dark. The limit for small text is 4.5:1. The table shows the worst 1% of the pixels below the text, in the three moods of `Daylight`. The other pixels are better.

| Pair | Light | Dark |
| --- | --- | --- |
| `lg-foreground` on a control | 10.1:1 | 4.7:1 |
| `lg-foreground` on a card | 9.5:1 | 5.9:1 |
| `lg-foreground` directly on the wall | 5.6:1 | 4.1:1 |
| `lg-muted` on a card | 6.2:1 | 5.2:1 |
| `lg-muted` on a control | 6.4:1 | 4.2:1 |
| `lg-muted` directly on the wall | 4.1:1 | 3.7:1 |
| `lg-placeholder` in a field | 5.5:1 | 4.1:1 |
| `fill-ink` on `lg-fill` | 7.1:1 | 5.0:1 |
| `destructive-ink` on `lg-destructive` | 5.7:1 | 7.1:1 |
| `lg-destructive` as text on `lg-surface` | 5.4:1 | 4.8:1 |

On the brightest lines of light, some pairs fall below the limit in dark, and secondary text on the bare wall falls below it in light too. Put secondary text on glass, and always write the verb on an action that deletes.

## Type

- The family is the system font: San Francisco on macOS and Segoe UI on Windows. An app then agrees with the system around it.
- Use `body` for text and `control` for labels.
- Use `title-window` for a window, `title-panel` for a modal or a dialog and `title-sheet` for a sheet.
- Use `label` for the heading of a sidebar group, and `caption` for the line below a window title.
- Do not use text below 10 px.

## Space and shape

- Use `space-2` between controls in a row and `space-3` between a label and its control.
- Use `space-4` between form rows and `space-5` around the content of a panel.
- Controls have three heights: `control-small`, `control-medium` and `control-large`. Select one with the `size` prop.
- Buttons and fields are capsules. Their corner is half of their height.
- Corners are large and round. Cards use `radius-card`. Modals and sidebars use `lg-modal-radius` and `lg-sidebar-radius`. Dialogs use `lg-dialog-radius`.

## Light

`Daylight` is the base of the look. The graphics processor calculates each picture from the laws of optics: the water moves, the glass bends and splits the light, and the light falls on the wall.

- Put the full window in one `Daylight`. The theme decides the time of the day: light is day, and dark is dusk.
- Select one mood for the app. `PEARL` is a grey lilac, for an app that a person uses all day. `BLOSSOM` is rose on a light sky. `CITRUS` is mint and cream.
- At dusk, a button with a colour has a lamp in it. This is the only thing in Luminance that makes its own light.
- Keep a space of 12 px or more between controls. The light of each one falls on the wall, 30 to 45 px below it and to the right.
- Do not put a picture between the glass and the wall. The glass bends only the wall, so it does not show the picture.
- A computer without a graphics processor shows a still picture, with the glass of the stylesheet. Check both.

## Glass

There are three kinds of glass. The controls select theirs. For a `Glass` card, select one with `variant`.

| Glass | Use |
| --- | --- |
| Base | Controls and small panes |
| Regular | Cards that hold text |
| Clear | Pictures and video, with short bold text |

In a `Daylight`, the glass bends the wall and throws light on it. Without one, and in a menu, a sheet or a dialog, the stylesheet draws the glass. These tokens set its light.

| Token | What it does here |
| --- | --- |
| `lg-blur` | Makes the bent light soft |
| `lg-glass-bend` | Bends the content at the edge more than Glisse does |
| `lg-glass-dispersion` | Separates the colours of the light more than Glisse does |
| `lg-saturate`, `lg-field-saturate` | Keep those colours pale |
| `lg-rim-shine`, `lg-field-shine` | Keep the light on the edge weak |

### Refraction at the edge

The edge of the glass bends and splits the light. It is on by default. One attribute, `data-glisse-refraction`, controls it, in a `Daylight` and in the stylesheet.

- Set `data-glisse-refraction="off"` on `<html>` to turn it off in the whole app, or on one element to turn it off there. The glass becomes flat, and keeps its blur.
- Set `data-glisse-refraction="on"` on an element to turn it on again inside a part where it is off. The nearest attribute wins.
- In an app, give the person a `Switch` for it, with the label "Refraction".
- Buttons with a fill show less of it, and so does the dark theme.
- A modal has no refraction, because its surface is almost opaque.

A pane larger than about 280 by 280 px blurs its background but does not bend it, unless a picture with `data-glisse-backdrop` is behind it.

These Glisse properties have no token yet.

| Property | What it changes |
| --- | --- |
| `--lg-glass-depth` | The width of the bent edge |
| `--lg-glass-zoom` | How much the glass magnifies |
| `--lg-press-stretch` | `normal` stretches the glass when a person drags it. `none` keeps its shape |
| `--lg-corner-shape` | `round` or `squircle` |

## Motion

- Movement uses springs. A pressed control becomes larger, and a thumb becomes a lens.
- In a `Fluid`, the glass moves as water: it stretches, pinches off, joins and wobbles. Use it for one group of actions in a view, not for each button.
- Colour and opacity changes use `lg-ease`.
- The light in an `Aura` moves slowly. It takes 14 seconds for one turn while the app listens, and 5 seconds while it thinks.
- When a person asks the system for less motion, the springs stop immediately. When a person asks for less transparency or more contrast, the glass becomes opaque. Do not write media queries for this.

## Icons

- Use [Lucide](https://lucide.dev) icons. They are outlines with one stroke width.
- Give an icon to a component in its `icon` prop. The component sets the size and the colour.
- Do not mix icon sets. Do not use an emoji or a text character as an icon.
- Luminance has no logo yet. Write the name in the system font.

## Electron windows

- Use one `TitleBar` in each window, across the full width. It moves the window and keeps clear of the native buttons.
- Set `titleBarStyle: "hidden"` and `titleBarOverlay` on the `BrowserWindow`. Without `titleBarOverlay`, the bar cannot find the native buttons.
- Put a `Sidebar` below the title bar for the primary navigation.
- `Daylight` uses the graphics processor all the time, at 30 pictures a second. On a laptop that uses its battery, set `flow` to 0: then it works only when something moves.

## Components by group

The Components section shows the components in this order.

| Group | Component | Use it for |
| --- | --- | --- |
| Surfaces | `Daylight` | The light and the wall of a window |
| | `Fluid` | Actions that split and join as drops of water |
| | `Glass` | A card or a pane |
| Actions | `Button` | An action |
| | `ContextMenu` | Actions on right-click |
| | `Menu` | More actions behind a button |
| Choices | `Checkbox` | One or more options in a form |
| | `Combobox` | One of many options, found by typing |
| | `RadioGroup` | One of 2 to 5 options in a form |
| | `SegmentedControl` | One of 2 to 5 views |
| | `Select` | One of many options |
| | `Switch` | On or off, immediately |
| Numbers | `Slider` | An approximate value |
| | `Stepper` | A small exact number |
| Text | `Input` | One line of text |
| | `SearchField` | Text to search for |
| Navigation | `ScrollArea` | Content that scrolls below a bar |
| | `Sidebar` | Sections of an app in a desktop window |
| | `TabBar` | Sections of an app in a compact window |
| | `Toolbar` | Actions at the top of a view |
| Overlays | `Dialog` | One question |
| | `Modal` | A form |
| | `Sheet` | Options for the page behind it |
| Status | `Aura` | Light that shows that the app listens or thinks |
| | `Progress` | A task with a known or unknown amount |
| | `Spinner` | A short wait |
| Window | `TitleBar` | The top of an Electron window |
