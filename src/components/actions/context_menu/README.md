Opens a list of actions where a person right-clicks.

## Use

- Use it on a row, a file or a picture.
- Make each action available in a second place, such as a toolbar or a `Menu`. A person cannot see a context menu.
- In Electron, this menu replaces the native menu in its area.

## Supply

- An `aria-label` that names the object, such as "File".
- The actions in `items`, with the same shape as the items of a `Menu`.
- The area in `children`.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `items` | `(MenuItem \| "separator")[]` | |
| `aria-label` | `string` | required |
| `disabled` | `boolean` | `false` |
| `onOpenChange` | `(open: boolean) => void` | |
