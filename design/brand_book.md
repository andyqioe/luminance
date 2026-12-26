Luminance is a set of glass controls for Electron apps and web apps. The controls are quiet: clear glass, warm greys, soft edges and flat type. The colour is behind them, on a painted wall in the last sun: dusty blue, mauve, peach and gold. Use this book to select a component and a token before you write a style of your own.

## Principles

- **Content first.** Glass is for controls and navigation. Put them above the content, not in the content.
- **Grey controls, coloured light.** The controls are grey, with a small warm tint of about 4%. Do not mix them with a neutral or a blue grey. Colour comes only from the wall, from the content of the app, and from `lg-destructive`.
- **Flat type.** Letters have one solid colour. Do not give them a shadow, a glow, a gradient, an outline or a texture. The type is light, with much space around it. Size and space show what is important, not weight.
- **One hint of sun.** Orange is the only saturated colour. `light-sun` is a small crescent where sunlight bends, on less than about 1% of a view. The light of an `Aura` that listens is the one other place for it.
- **Greys do the work.** The contrast is between greys, from almost black to a soft light grey. Do not use pure black or pure white for a surface or for text. White is only for the mark in a checkbox or a radio button, and for the thumb of a switch or a slider. The text is a warm grey, and the label on a filled button is a warm white.
- **A calm wall.** The brightest line of light stays below pure white, and the paint shows through it. Do not add a lamp, a hard ray or a white highlight.
- **Soft edges.** Separate surfaces with blur, tone and a wide shadow. Do not add an outline.
- **Glass needs a scene.** Put `Daylight`, a picture or content that scrolls behind the glass. On a flat page, the glass has nothing to bend.
- **One primary action.** Fill one button in a view with `lg-fill`. All other buttons stay clear.
- **Tokens before styles.** Each number of the system is a token. Change a token to change the look. Do not write a rule that overrides a component.

## Text

- Write short, direct sentences. Speak to the reader as "you".
- Start a button label with a verb: "New note", "Delete", "Copy link".
- Use sentence case: "New project", not "New Project".
- Put an ellipsis on a command that needs more input: "Print…".
- In a dialog, ask the question in the title and give the result in the description: "Delete “Notes”?", "You cannot undo this action."
- Do not use emoji.

## Colour

- Set text and icons in `lg-foreground`. Set secondary text in `lg-muted`.
- Use `lg-fill` only for the primary action, the slider and the selected tab. It is a grey, not a hue. In the dark theme, the primary button uses `button-fill`: the same grey, but a part of the wall shows through it.
- Use `lg-destructive` only for an action that deletes data. Always add a verb, because colour alone is not sufficient.
- Use `lg-on` only for a switch that is on. The position of the thumb also shows the state.
- Use the six `light-` colours only for light at the edge of the glass. Do not use them for text, a fill, an icon or a chart.
- Use `light-sun` only where the glass brings sunlight together: the bottom right corner of a pane. Do not use it for text, a fill, an icon, a chart or a warning.
- The `aura_voice_` and `aura_thought_` colours are only for an `Aura`. The first group is warm, and the second one is cool, so a person can tell the two states apart.
- The `daylight_` colours are only for the wall.
- Use `lg-surface` for a panel that holds a form. It is almost opaque, so text stays clear on it.
- Each colour has a light value and a dark value. The system appearance selects the value. To force one, set `data-theme="light"` or `data-theme="dark"` on an element.
- In the dark theme, the opaque greys lean a little to red. The wall is blue or plum at dusk, and a grey with a yellow tint looks green on it.

Tokens with the note "Internal to Glisse" can change when Glisse changes. Change them only when a token without the note is not sufficient.

### Contrast

The text is a warm grey, not black and not white. This softness is a decision of the design, and it has a cost: most small text is below 4.5:1, the usual limit for small text.

The table shows the pixels below the text in the look Sunset. The first number is the middle one, and the second number is the worst 1%.

| Pair | Light | Dark |
| --- | --- | --- |
| `lg-foreground` on a card | 4.6:1, 3.5:1 | 3.0:1, 1.9:1 |
| `lg-foreground` in a sidebar | 5.1:1, 3.1:1 | 3.8:1, 2.2:1 |
| `lg-foreground` on a control | 3.7:1, 2.3:1 | 2.9:1, 1.8:1 |
| `wall-text` directly on the wall | 3.3:1, 2.7:1 | 3.9:1, 1.8:1 |
| `lg-foreground` directly on the wall | 2.0:1, 1.6:1 | 3.9:1, 1.8:1 |
| `lg-muted` on a card | 3.6:1, 2.8:1 | 2.6:1, 1.8:1 |
| `lg-muted` in a sidebar | 3.9:1, 2.6:1 | 3.3:1, 2.0:1 |
| `lg-placeholder` in a field | 2.7:1, 2.4:1 | 2.4:1, 1.7:1 |
| `button-label` on the primary button | 7.8:1, 6.0:1 | 4.6:1, 3.7:1 |
| `button-label` on `lg-destructive` | 4.5:1, 3.5:1 | 2.9:1, 2.7:1 |

- Put text that a person must read on a card or in a sidebar.
- The surface decides the colour of its text. A `Daylight` gives `wall-text` to its content, and a pane of glass gives `lg-foreground`. In light, the wall is darker than the glass, so its text is darker too, and both look equally soft.
- Only the title of a page and the line below it are large enough for `lg-foreground` on the wall.
- Always write the verb on an action that deletes. As text on `lg-surface`, `lg-destructive` has a contrast of 5.0:1 in light and 3.3:1 in dark.
- When a person asks the system for more contrast, the glass becomes a solid surface. On `lg-surface` the text then has a contrast of 6.6:1 in light and 5.0:1 in dark.
- For an app with much small text, make `lg-foreground`, `lg-muted` and `lg-placeholder` darker in light and lighter in dark.

## Type

- The family is the system font: San Francisco on macOS and Segoe UI on Windows. An app then agrees with the system around it.
- The larger the text, the thinner it is: 200 for the title of a page, 300 for the title of a card, 350 for a paragraph and 400 for all smaller text. The label of a tab and a key are the smallest, and they have 500. On Windows the system font starts at 300, so a large title is a little heavier there.
- Do not use bold text for what is important. Make it larger, or give it more space.
- Do not make small text thinner than its style. A thin letter and a soft colour together are hard to read.
- Use `title-page` one time on a page, and `lead` for the line below it.
- Use `title-card` for a card or a section, `title-sheet` for a sheet, `title-panel` for a modal or a dialog, and `title-window` for a window.
- Use `body` for a paragraph, `row` for the name in a row, and `detail` for the line below that name.
- Use `control` for the label of a control, `label` for the heading of a sidebar group, and `caption` for the line below a window title.
- Do not use text below 10 px.

In CSS, a text style has two properties, because `font` has no place for the space between the letters:

```css
h1 {
  font: var(--type-title-page);
  letter-spacing: var(--tracking-title-page);
}
```

## Space and shape

- Give each thing more space than it needs. Remove something before you make a space smaller.
- Use `space-3` between controls in a row, `space-4` between a label and its control, and `space-5` between rows.
- Use `space-6` between the parts of a card, and `space-7` around them.
- Use `space-8` between the blocks of a page, and `space-9` above its title.
- Controls have three heights: `control-small`, `control-medium` and `control-large`. Select one with the `size` prop.
- Buttons and fields are capsules. Their corner is half of their height.
- Corners are large and round. Cards use `radius-card`. Modals and sidebars use `lg-modal-radius` and `lg-sidebar-radius`. Dialogs use `lg-dialog-radius`.

## Light

`Daylight` is the background of a window. The graphics processor calculates its light from the laws of optics. It does not change the components on it.

- Put the full window in one `Daylight`. The theme decides the time of the day: light is day, and dark is dusk.
- Put small text on glass. The water moves, so a bright line can come behind each part of the page.
- A computer without a graphics processor shows a still picture. Check both.

## Looks

A look is a set of values for the tokens. Select one look for the app, not for each view.

| Look | What a person sees | How to select it |
| --- | --- | --- |
| Sunset | Dusty blue that becomes peach, and gold near the bottom of the window | It is the usual look |
| Pearl | A grey lilac, for an app that a person uses all day | `<html data-look="pearl">` |
| Blossom | Rose on a light sky | `<html data-look="blossom">` |
| Citrus | Mint and cream | `<html data-look="citrus">` |

To make a look of your own, use the studio in the gallery. It has a slider or a colour for each token, and it gives your look as one stylesheet. Import that file after the stylesheet of Luminance.

- A number that differs between the themes has two tokens: the name ends with `_day` for the light theme, and with `_dusk` for the dark theme.
- After a change of the wall or of the glass, check the contrast of the text again. The table above is for the usual values.

## Glass

There are three kinds of glass. The controls select theirs. For a `Glass` card, select one with `variant`.

| Glass | Use |
| --- | --- |
| Base | Controls and small panes |
| Regular | Cards that hold text |
| Clear | Pictures and video, with a short, large text |

These tokens set the light in the glass.

| Token | What it does here |
| --- | --- |
| `lg-blur`, `card-blur`, `menu-blur`, `clear-blur` | Make the bent light soft: below a control, below a card or a dialog, below a menu, and below clear glass |
| `lg-glass-bend` | Bends the content at the edge more than Glisse does |
| `lg-glass-dispersion` | Separates the colours of the light more than Glisse does |
| `lg-saturate`, `lg-field-saturate` | Keep those colours pale |
| `lg-rim-shine`, `lg-field-shine` | Keep the light on the edge weak |
| `glass_gain_day`, `glass_gain_dusk`, `field_gain_day`, `field_gain_dusk` | Change the brightness of the wall behind the glass |
| `edge_strength_day`, `edge_strength_dusk`, `edge_filled`, `edge_width`, `edge_sun` | Set the split light at the edge: its strength, its width, and the orange in the corner |

### Refraction at the edge

The edge of the glass bends and splits the light: warm at the top left and cool at the bottom right, with a small crescent of `light-sun` in the bottom right corner. It is on by default. One attribute, `data-glisse-refraction`, controls it.

- Set `data-glisse-refraction="off"` on `<html>` to turn it off in the whole app, or on one element to turn it off there. The glass keeps its blur.
- Set `data-glisse-refraction="on"` on an element to turn it on again inside a part where it is off. The nearest attribute wins.
- In an app, give the person a `Switch` for it, with the label "Refraction".
- Buttons with a fill show less of it, and so does the dark theme.
- A modal has no refraction, because its surface is almost opaque.

A pane larger than about 280 by 280 px blurs its background but does not bend it, unless a picture with `data-glisse-backdrop` is behind it.

These Glisse properties have no token yet.

| Property | What it changes |
| --- | --- |
| `--lg-glass-depth` | The width of the bent edge, on glass above a picture with `data-glisse-backdrop` |
| `--lg-glass-zoom` | How much that glass magnifies |
| `--lg-press-stretch` | `normal` stretches the glass when a person drags it. `none` keeps its shape |
| `--lg-corner-shape` | `round` or `squircle` |

## Motion

- Movement uses springs. A pressed control becomes larger, and a thumb becomes a lens.
- In a `Fluid`, the glass moves as water: it stretches, pinches off, joins and wobbles. Use it for one group of actions in a view, not for each button.
- Colour and opacity changes use `lg-ease`.
- The water on the wall moves slowly. The pointer makes small ripples on it.
- The light of an `Aura` never flashes. While the app listens, it follows the voice, and its colours go around the glass in 14 seconds. While the app thinks, a bright part runs through the line in about 4 seconds.
- When a person asks the system for less motion, the springs and the water stop immediately. When a person asks for less transparency or more contrast, the glass becomes opaque. Do not write media queries for this.

## Icons

- Use [Lucide](https://lucide.dev) icons. They are outlines with one stroke width.
- Give an icon to a component in its `icon` prop. The component sets the size and the colour.
- Do not mix icon sets. Do not use an emoji or a text character as an icon.
- Luminance has no logo yet. Write the name in the system font.

## Electron windows

- Use one `TitleBar` in each window, across the full width. It moves the window and keeps clear of the native buttons.
- Set `titleBarStyle: "hidden"` and `titleBarOverlay` on the `BrowserWindow`. Without `titleBarOverlay`, the bar cannot find the native buttons.
- Put a `Sidebar` below the title bar for the primary navigation.
- Large glass surfaces use the graphics processor. If a window is slow, turn the refraction off.
- `Daylight` makes 30 pictures a second, and the browser draws the glass above it again for each one. On a laptop that uses its battery, set `daylight_flow` to 0. Then the wall is still.

## Components by group

The Components section shows the components in this order.

| Group | Component | Use it for |
| --- | --- | --- |
| Surfaces | `Daylight` | The wall and the light behind a window |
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
