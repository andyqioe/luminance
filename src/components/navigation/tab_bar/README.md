Changes between the main sections of an app in a small window.

## Use

- Use a tab bar in a compact window or in a web app on a phone.
- Use a `Sidebar` in a full desktop window.
- Use 3 to 5 tabs. Give each tab an icon and a label of one word.

## Supply

- An `aria-label`.
- The tabs in `items`, and a `defaultValue`.
- An `href` on each tab, if a tab opens a route. Then give the link component of your router in `link`.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `items` | `{ value, label, icon?, href? }[]` | |
| `value`, `defaultValue` | `string \| null` | |
| `onValueChange` | `(value: string) => void` | |
| `link` | `ElementType` | `"a"` |
