Accepts one line of text.

## Use

- Use `trailing` for a unit, a shortcut key or a small button.
- Use `clearable` when a person frequently starts again.
- A placeholder is an example, not a label. It goes away when the person types.

## Supply

- A `<label>` or an `aria-label`.
- `value` with `onValueChange`, or `defaultValue` alone. The function gets the text, not an event.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `value`, `defaultValue` | `string` | `""` |
| `onValueChange` | `(value: string) => void` | |
| `icon`, `trailing` | `ReactNode` | |
| `clearable` | `boolean` | `false` |
| `size` | `"sm" \| "md" \| "lg"` | 40 px, or the size of the modal |
