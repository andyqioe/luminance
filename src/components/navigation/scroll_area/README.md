Scrolls content below a bar, and fades the content behind the bar.

## Use

- Use it when a toolbar, a title bar or a footer stays in place on top of a list.
- Do not make a blur or a mask of your own for this.

## Supply

- The bar, with `position: absolute` at the top of the same parent.
- The height of the bar in `bar`. If a footer stays at the bottom, give its height in `foot`.
- A parent with a height. The area fills it.

## Props

| Prop | Type |
| --- | --- |
| `bar` | `number \| string` |
| `foot` | `number \| string` |
