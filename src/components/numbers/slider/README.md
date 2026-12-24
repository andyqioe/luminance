Sets an approximate value in a range.

## Use

- Use a slider when the exact value is not important, such as volume.
- Use a `Stepper` for a small exact number.
- Apply the value while the person moves the slider.

## Supply

- An `aria-label`.
- `min`, `max` and `step`, if the range is not 0 to 100.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `value` | `number` | |
| `defaultValue` | `number` | `min` |
| `onValueChange` | `(value: number) => void` | |
| `min`, `max`, `step` | `number` | `0`, `100`, `1` |
