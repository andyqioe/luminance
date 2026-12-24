Puts the actions of a view in one bar, in groups of glass.

## Use

- Put related buttons in one group. Each group is one piece of glass.
- Use `"spacer"` to move the next groups to the far end.
- Use `pressed` for a button that stays on, such as a view mode.
- At the top of an Electron window, use `TitleBar`. It is a toolbar that also moves the window.

## Supply

- An `aria-label`.
- The groups in `items`. An array of buttons is a group. Any other element stays as it is.
- A `ToolbarTitle` with the name of the open object.

## Props

| Prop | Type |
| --- | --- |
| `items` | `(ToolbarItem[] \| ReactNode \| "spacer")[]` |
| `ToolbarItem` | `{ label, icon?, onSelect?, href?, target?, disabled?, pressed? }` |
| `ToolbarTitle` `title`, `subtitle` | `ReactNode` |
