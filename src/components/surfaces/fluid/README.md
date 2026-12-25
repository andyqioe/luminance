Turns its children into one body of water. Each child is a drop.

This component is an addition to Glisse. The drops bend and split the light behind them, as the other glass does, but their shape is not fixed:

- **Join:** two drops with less than 15 px between them join with a neck.
- **Split:** a new child comes out of the nearest drop and pinches off. A child that goes away flows back.
- **Wobble:** the edge shakes when a neck breaks or closes, and when a person presses. Small drops shake faster than large drops, as real water does.
- **Ripple:** a ring goes out from the point of a press.
- **Pull:** a person can pull a drop up to about 50 px. It becomes harder with distance, and the drop goes back at the end.

## Use

- Use it for one group of actions that opens and closes, such as "Share".
- Use the `gap` of the element to select the shape at rest. Below 15 px, the drops are one body. The default is `space-5`, which keeps them apart.
- Use at most 6 drops in one `Fluid`, and one or two in a view. The water uses more of the processor than other glass while it moves. It uses nothing when it is still.
- Do not put it in an element that has `overflow: hidden` and round corners. Chromium then does not cut the water to its shape.
- Do not put a field for text in it. A pull stops the selection of text.

## Supply

- Buttons as direct children, with a `key` on each child that comes and goes.
- A backdrop. On a flat page there is nothing to bend.

## Behaviour

- When a person asks the system for less motion, the drops go to their places immediately.
- `data-glisse-refraction="off"` stops the bend. The water keeps its shape and its movement.
- Safari and Firefox show the shape, the light and the movement, but not the bend.

## Props

It accepts all props of a `<div>`. The default layout is a row that wraps.

## Change the water

The shape, the movement and the light of the water are tokens. Set them for the full app, or for one `Fluid`:

```css
.actions {
  --fluid_neck: 44;
  --fluid_bend: 50;
}
```

| Token | Usual value | What it changes |
| --- | --- | --- |
| `fluid_neck` | `30` | Two drops join when the space between them is less than half of this, in px |
| `fluid_bend` | `34` | How far the edge moves the content behind it, in px |
| `fluid_dispersion` | `0.22` | The colour split |
| `fluid_stiffness`, `fluid_damping` | `190`, `15` | The spring that brings a drop to its place |
| `fluid_wobble`, `fluid_thickness` | `21`, `0.13` | How fast the edge shakes, and how soon it stops |

The studio in the gallery has a slider for each one.
