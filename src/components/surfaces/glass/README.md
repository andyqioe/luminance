The base material. All other components use it.

## Use

- Use `Glass` for a surface that no other component gives you, such as a card or a caption.
- Use `variant="regular"` below text. It blurs the background most.
- Use `variant="clear"` only on pictures and video, with short bold text.
- Do not put a button, a toolbar or a field in `Glass` only to make it glass. Those controls are glass already.

## Supply

- A `borderRadius`. The glass gets its shape from it. Use `radius-card` for a card.
- Something behind the glass: a picture, colour or content that scrolls. On a flat page, you see only an outline.
- The `data-glisse-backdrop` attribute on that picture, if the app must also run in Safari or Firefox. Electron does not need it.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `variant` | `"regular" \| "clear"` | the glass of the controls |
| `interactive` | `boolean` | `false` |
| `tint` | `string` | |
