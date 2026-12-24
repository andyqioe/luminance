Finds one option in a long list while a person types.

## Use

- Use a combobox when the list is too long to read in a `Select`.
- Write a short `empty` text that tells the person what to do next.
- To get items from a server, use `onInputValueChange` and set `items` again.

## Supply

- A `<label>` or an `aria-label`.
- The options in `items`.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `items` | `{ value, label?, disabled? }[]` | |
| `value`, `defaultValue` | `string \| null` | `null` |
| `onValueChange` | `(value: string \| null) => void` | |
| `inputValue`, `onInputValueChange` | `string`, `(text: string) => void` | |
| `filter` | `(item, text) => boolean` | the label contains the text |
| `empty` | `ReactNode` | `"No results"` |
| `size` | `"sm" \| "md" \| "lg"` | 40 px, or the size of the modal |
