Selects one option from a short list, with all options in view.

## Use

- Use a radio group for 2 to 5 options in a form.
- Use a `SegmentedControl` to change a view.
- Use a `Select` when there are more than 5 options.

## Supply

- An `aria-label` for the group.
- The options in `items`, and a `defaultValue`.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `items` | `{ value, label, disabled? }[]` | |
| `value`, `defaultValue` | `string \| null` | `null` |
| `onValueChange` | `(value: string) => void` | |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` |
| `name` | `string` | |
| `disabled` | `boolean` | `false` |
