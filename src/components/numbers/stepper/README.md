Changes a small number one step at a time.

## Use

- Use a stepper for a count, such as copies or guests.
- Show the number adjacent to the stepper. The stepper does not show it.

## Supply

- An `aria-label`.
- `min` and `max`. A button stops at its limit.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `value` | `number` | |
| `defaultValue` | `number` | `0` |
| `onValueChange` | `(value: number) => void` | |
| `min`, `max` | `number` | |
| `step` | `number` | `1` |
| `size` | `"sm" \| "md" \| "lg"` | 32 px, or the size of the modal |
