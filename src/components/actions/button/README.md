Starts an action.

## Use

- Use one `variant="filled"` button in a view, for the primary action. Its fill is `lg-fill`.
- Use `destructive` for an action that deletes data. Its glass is `lg-destructive`.
- Set `loading` while the action runs. The button keeps its focus and ignores presses.
- Set the height with `size`: `sm` is 28 px, `md` is 32 px and `lg` is 40 px. Do not set a CSS height.

## Supply

- A label that starts with a verb, such as "Delete" or "New note".
- An `aria-label`, if the button has only an icon.
- An icon that uses `currentColor`. The button sets its size.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `variant` | `"glass" \| "filled"` | `"glass"` |
| `size` | `"sm" \| "md" \| "lg"` | 40 px, or the size of the modal |
| `icon` | `ReactNode` | |
| `destructive` | `boolean` | `false` |
| `loading` | `boolean` | `false` |
| `tint` | `string` | |
