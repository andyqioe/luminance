Sets one option on or off immediately.

## Use

- Use a switch when the change has an effect immediately.
- Use a `Checkbox` when a person must press a button to apply the change.
- The track is `lg-on` when the switch is on and `lg-track` when it is off.

## Supply

- A `<label>` around the text and the switch, or an `aria-label`.
- `checked` with `onCheckedChange`, or `defaultChecked` alone.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `checked` | `boolean` | |
| `defaultChecked` | `boolean` | `false` |
| `onCheckedChange` | `(checked: boolean) => void` | |
