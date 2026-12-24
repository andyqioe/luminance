Luminance is a set of glass controls for Electron apps and web apps. The glass bends, blurs and lights the content behind it. Use this book to select a component and a token before you write a style of your own.

## Principles

- **Content first.** Glass is for controls and navigation. Put them above the content, not in the content.
- **Glass needs a scene.** Put a picture, a colour or content that scrolls behind the glass. On a flat page, glass is only an outline.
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
- Use `lg-fill` only for the primary action, the slider and the selected tab.
- Use `lg-destructive` only for an action that deletes data. Always add a verb, because colour alone is not sufficient.
- Use `lg-on` only for a switch that is on.
- Use `lg-surface` for a panel that holds a form. It is almost opaque, so text stays clear on it.
- Each colour has a light value and a dark value. The system appearance selects the value. To force one, set `data-theme="light"` or `data-theme="dark"` on an element.

Tokens with the note "Internal to Glisse" can change when Glisse changes. Change them only when a token without the note is not sufficient.

### Contrast

Some source colours are below the usual limit of 4.5:1 for small text. They keep their source values for now.

| Pair | Light | Dark |
| --- | --- | --- |
| White text on `lg-fill` | 3.5:1 | 3.2:1 |
| White text on `lg-destructive` | 3.6:1 | 3.4:1 |
| `lg-muted` on `lg-surface` | 3.4:1 | 6:1 |
| `lg-placeholder` on `lg-surface` | 3.9:1 | 8:1 |

The focus ring `lg-ring` on `lg-surface` is 2.8:1 in light. Its limit is 3:1.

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
- Cards use `radius-card`. Modals and sidebars use `lg-modal-radius` and `lg-sidebar-radius`. Dialogs use `lg-dialog-radius`.

## Glass

There are three kinds of glass. The controls select theirs. For a `Glass` card, select one with `variant`.

| Glass | Use |
| --- | --- |
| Base | Controls and small panes |
| Regular | Cards that hold text |
| Clear | Pictures and video, with short bold text |

These properties set the look and the feel of the glass. They have no token yet, because their defaults change with the component or with the theme.

| Property | What it changes |
| --- | --- |
| `--lg-blur` | The amount of blur behind the glass |
| `--lg-glass-bend` | How much the edge bends the content behind it |
| `--lg-glass-depth` | The width of the bent edge |
| `--lg-glass-dispersion` | How much the edge separates colours |
| `--lg-glass-zoom` | How much the glass magnifies |
| `--lg-rim-shine` | The light on the edge: 0.3 in light and 0.13 in dark |
| `--lg-press-stretch` | `normal` stretches the glass when a person drags it. `none` keeps its shape |
| `--lg-corner-shape` | `round` or `squircle` |

## Motion

- Movement uses springs. A pressed control becomes larger, and a thumb becomes a lens.
- Colour and opacity changes use `lg-ease`.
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
- Large glass surfaces use the graphics processor. If a window is slow, set `data-glisse-refraction="off"` on `<html>`. The glass keeps its blur and its light.

## Components by group

The Components section shows the components in this order.

| Group | Component | Use it for |
| --- | --- | --- |
| Surfaces | `Glass` | A card or a pane |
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
| Status | `Progress` | A task with a known or unknown amount |
| | `Spinner` | A short wait |
| Window | `TitleBar` | The top of an Electron window |
