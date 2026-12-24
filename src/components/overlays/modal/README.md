Shows a form or a panel in the middle of the window, and stops the page until the person closes it.

## Use

- Use a modal for a short form, such as a new project or a print panel.
- Use a `Dialog` for one question.
- Set `size` on the modal, not on each control. Use `sm` for a compact panel.
- The surface is `lg-surface`, the corner is `lg-modal-radius` and the largest width is `lg-modal-width`.

## Supply

- The parts in this order: `Modal.Header` with `Modal.Title`, then `Modal.Body`, then `Modal.Footer`.
- `Modal.Close` with no text for the close button in the header.
- The primary button last in the footer.

You can also use the `title`, `action` and `footer` props. They make the same parts.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `open`, `defaultOpen` | `boolean` | `false` |
| `onOpenChange` | `(open: boolean) => void` | |
| `title`, `action`, `footer` | `ReactNode` | |
| `closeButton` | `boolean` | `true` |
| `dismissible` | `boolean` | `true` |
| `size` | `"sm" \| "md" \| "lg"` | |
