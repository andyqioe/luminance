Luminance is a set of glass controls for Electron apps and web apps. It looks like a black-and-white photograph of water: soft edges, strong greys, and colour only where the sun touches a wave. Use this book to select a component and a token before you write a style of your own.

## Principles

- **Content first.** Glass is for controls and navigation. Put them above the content, not in the content.
- **Warm grey first.** The controls are grey, with a small orange tint of about 4%. Do not mix them with a neutral or a blue grey. Colour comes only from light that bends, from the content of the app, and from `lg-destructive`.
- **One hint of sun.** `light-sun` is the only saturated colour. It is a thin line or a small crescent where sunlight bends, on less than about 1% of a view. The grey around it makes it bright.
- **Greys do the work.** The contrast is between greys, from almost black to a soft light grey. Do not use pure black or pure white for a surface or for text. White is only for labels on a filled button and for the thumb of a switch or a slider.
- **Diffused light.** Light comes through water, not from a lamp. In the light theme, the brightest part of a scene stays at about 90% of white, and most of it is a middle grey. Do not use a hard ray or a white highlight.
- **Soft edges.** Separate surfaces with blur, tone and a wide shadow. Do not add an outline.
- **Glass needs a scene.** Put a picture, a soft gradient or content that scrolls behind the glass. On a flat page, the glass has nothing to bend.
- **One primary action.** Fill one button in a view with `lg-fill`. All other buttons stay clear.
- **Tokens before styles.** Change a token to change the look. Do not write a rule that overrides a component.

## Text

- Write short, direct sentences. Speak to the reader as "you".
- Start a button label with a verb: "New note", "Delete", "Copy link".
- Use sentence case: "New project", not "New Project".
- Put an ellipsis on a command that needs more input: "Print…".
- In a dialog, ask the question in the title and give the result in the description: "Delete “Notes”?", "You cannot undo this action."
- Do not use emoji.

## Colour

- Set text and icons in `lg-foreground`. Set secondary text in `lg-muted`.
- Use `lg-fill` only for the primary action, the slider and the selected tab. It is a grey, not a hue.
- Use `lg-destructive` only for an action that deletes data. Always add a verb, because colour alone is not sufficient.
- Use `lg-on` only for a switch that is on. The position of the thumb also shows the state.
- Use the six `light-` colours only for light, as in an `Aura` or at the edge of the glass. Do not use them for text, a fill, an icon or a chart.
- Use `light-sun` only where the glass brings sunlight together: the bottom right corner of a pane, one short part of an `Aura`, or a thin line in a backdrop. Do not use it for text, a fill, an icon, a chart or a warning.
- Use `lg-surface` for a panel that holds a form. It is almost opaque, so text stays clear on it.
- Each colour has a light value and a dark value. The system appearance selects the value. To force one, set `data-theme="light"` or `data-theme="dark"` on an element.

Tokens with the note "Internal to Glisse" can change when Glisse changes. Change them only when a token without the note is not sufficient.

### Contrast

Text stays dark on light and light on dark. Put text that has no glass behind it on a calm part of the scene, not on the dark side of a wave. The limit for small text is 4.5:1.

| Pair | Light | Dark |
| --- | --- | --- |
| `lg-foreground` on a field, on the darkest or brightest part of the backdrop | 7.2:1 | 4.1:1 |
| White text on `lg-fill` | 10.5:1 | 4.5:1 |
| `lg-muted` on `lg-surface` | 9.1:1 | 8.1:1 |
| `lg-placeholder` in a field, on the darkest or brightest part of the backdrop | 4.8:1 | 3.5:1 |
| `lg-muted` directly on the same part of the backdrop | 2.1:1 | 3.7:1 |
| White text on `lg-destructive` | 5.6:1 | 3.4:1 |
| `lg-destructive` as text on `lg-surface` | 4.5:1 | 3.2:1 |

The first row and the last four are below the limit in dark, and secondary text directly on the backdrop is below it in light too. These are the worst points of the scene, not its typical part. Put secondary text on glass, keep the brightest part of a dark backdrop away from fields, and always write the verb on an action that deletes.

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

## Glass

There are three kinds of glass. The controls select theirs. For a `Glass` card, select one with `variant`.

| Glass | Use |
| --- | --- |
| Base | Controls and small panes |
| Regular | Cards that hold text |
| Clear | Pictures and video, with short bold text |

These tokens set the light in the glass.

| Token | What it does here |
| --- | --- |
| `lg-blur` | Makes the bent light soft |
| `lg-glass-bend` | Bends the content at the edge more than Glisse does |
| `lg-glass-dispersion` | Separates the colours of the light more than Glisse does |
| `lg-saturate`, `lg-field-saturate` | Keep those colours pale |
| `lg-rim-shine`, `lg-field-shine` | Keep the light on the edge weak |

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
- Large glass surfaces use the graphics processor. If a window is slow, turn the refraction off.

## Components by group

The Components section shows the components in this order.

| Group | Component | Use it for |
| --- | --- | --- |
| Surfaces | `Fluid` | Actions that split and join as drops of water |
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
