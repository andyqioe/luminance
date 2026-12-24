Selects one or more options from a list.

## Use

- Use checkboxes when a person can select more than one option.
- Use `indeterminate` when only some of the related options are on.
- Use a `Switch` when the change has an effect immediately.

## Supply

- A `<label>` around the checkbox and its text.
- `checked` with `onCheckedChange`, or `defaultChecked` alone.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `checked` | `boolean` | |
| `defaultChecked` | `boolean` | `false` |
| `onCheckedChange` | `(checked: boolean) => void` | |
| `indeterminate` | `boolean` | `false` |
