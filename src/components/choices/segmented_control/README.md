Changes between 2 to 5 views or modes.

## Use

- Use it to change what a view shows, such as day, week and month.
- Use labels of one word. All segments have the same width.
- Use a `TabBar` for the main sections of an app.

## Supply

- An `aria-label` for the group.
- The segments in `items`, and a `defaultValue`.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `items` | `{ value, label }[]` | |
| `value`, `defaultValue` | `string \| null` | |
| `onValueChange` | `(value: string) => void` | |
| `size` | `"sm" \| "md" \| "lg"` | 32 px, or the size of the modal |
