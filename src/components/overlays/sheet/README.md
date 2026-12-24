Slides a panel up from the bottom of the window.

## Use

- Use a sheet for options that belong to the page behind it.
- Use `snapPoints` when the sheet can stay at more than one height.
- In a desktop window, a `Modal` is usually better for a form.

## Supply

- A `title` or an `aria-label`.
- A button in `action`, or `closeButton`, so that a person with a pointer can close the sheet.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `open`, `defaultOpen` | `boolean` | `false` |
| `onOpenChange` | `(open: boolean) => void` | |
| `title`, `action` | `ReactNode` | |
| `closeButton` | `boolean` | `false` |
| `snapPoints` | `(number \| string)[]` | the height of the content |
| `fadeFromIndex` | `number` | the tallest point |
| `handle` | `boolean` | `true` |
| `fullWidth` | `boolean` | `false` |
| `dismissible` | `boolean` | `true` |
