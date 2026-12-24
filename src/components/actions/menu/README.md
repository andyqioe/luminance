Opens a list of actions from a button.

## Use

- Use a menu for actions that do not need a button of their own.
- Put an action that deletes last, after a separator.
- Do not put a menu in a parent that has `overflow: hidden`. The menu opens in place, so the parent cuts it off.
- To let a person choose a value, use `Select`.

## Supply

- An `aria-label`. It names the button and the menu.
- The actions in `items`. Each action has a `label` and an `onSelect` function.
- An icon for all actions or for none.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `items` | `(MenuItem \| "separator")[]` | |
| `aria-label` | `string` | required |
| `icon` | `ReactNode` | an ellipsis |
| `align` | `"start" \| "end"` | `"end"` |
