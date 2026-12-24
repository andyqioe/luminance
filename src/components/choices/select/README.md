Selects one option from a native list.

## Use

- Use a select for 5 or more options, or when space is small.
- Use a `Combobox` when a person must type to find an option.
- The operating system draws the open list. Tokens do not change it.

## Supply

- A `<label>` or an `aria-label`.
- The options in `items`. The first option is the default.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `items` | `{ value, label, disabled? }[]` | |
| `value`, `defaultValue` | `string` | the first item |
| `onValueChange` | `(value: string) => void` | |
| `size` | `"sm" \| "md" \| "lg"` | 40 px, or the size of the modal |
