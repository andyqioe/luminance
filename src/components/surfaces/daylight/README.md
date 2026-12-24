Lights all the glass in it with one sun. The graphics processor sends the light through moving water and through each piece of glass to a painted wall.

This component is an addition to Glisse. Put it around a window or a page. The controls in it stay normal controls, but their glass becomes real: it bends the wall behind it, and it throws light and shadow on that wall.

## What it calculates

Each picture follows the way of the light. All steps run on the graphics processor.

| Step | Law |
| --- | --- |
| **Water** | The wave equation moves the ripples. Long waves have the speed that gravity and surface tension give them. |
| **Refraction** | Snell's law, at the front and at the back of the glass, with total internal reflection. |
| **Light on the wall** | A net of beams goes through the water and the glass. Where the glass makes a beam narrow, its light becomes strong. |
| **Colours** | Cauchy's equation gives each wavelength its own index of refraction. Nine slices of the spectrum come together with the CIE 1931 curves. |
| **Reflection** | Fresnel's equations, and thin-film interference in a layer of about 130 nm for the pearl. |
| **Glass with a colour** | The law of Beer and Lambert. Thick glass is darker than thin glass. |
| **The wall** | Red light goes farther into the wall than blue light. So the edge of a shadow is coral. |

The laws are real, but two amounts are not. The colour split is 9 times that of window glass, and the pearl layer is strong. With real amounts, a control of 40 px shows almost no colour.

The wall is a painting. Many strokes of a brush cover it, and the light of the water follows the strokes. Light from glass stays sharp.

## Use

- Use one `Daylight`, around the full window. A `Daylight` in another one does not make a second wall. It changes the light of the outer one until it goes away.
- Put controls directly on the wall, and text on glass.
- Select a `mood` for the app, not for each view.

## Supply

- The stylesheet of Luminance. The theme decides the time of the day: light is day, and dark is dusk. At dusk, buttons with a colour have a lamp in them.
- `data-lens` on a round `Glass` to make a ball of glass. A ball is an ornament. Do not put text on it.
- `--daylight_still` in the stylesheet of the app, if you have a still picture for computers without a graphics processor. The value is a CSS `background`. Without it, they show the pale colours of the light.

## Behaviour

- A press moves the glass nearer to the wall. The pointer makes ripples on the water.
- Menus, sheets, dialogs and `Fluid` keep the glass of the stylesheet, because they lie above other controls.
- `data-glisse-refraction="off"` makes the glass flat. The nearest attribute wins.
- The water moves at 30 pictures a second, and at the full speed of the screen while there are ripples. It stops when the page is hidden. Set `flow` to 0 to stop it: then there is a new picture only when something moves.
- With `is_still`, there is one picture, and a new one only after a change of the page. Between them, the graphics processor is free. Use it on a page with many Daylights, such as a design canvas or a list of previews.
- When a person asks the system for less motion, the water is still. When a person asks for less transparency or more contrast, the canvas shows only the wall, and the glass of the stylesheet becomes opaque.
- When the computer is slow, the picture gets fewer pixels. When it is much too slow, or has no graphics processor or no WebGL 2, the glass of the stylesheet stays on a still picture.
- While a list scrolls quickly, its glass can be one picture behind its text.

## Props

It accepts all props of a `<div>`, and these:

| Prop | Type | Default |
| --- | --- | --- |
| `mood` | `DaylightMood.PEARL \| BLOSSOM \| CITRUS` | `PEARL` |
| `optics` | `Partial<DaylightOptics>` | |
| `is_still` | `boolean` | `false` |

| Value in `optics` | Default | What it changes |
| --- | --- | --- |
| `index` | `1.5` | The index of refraction. Window glass is 1.52, and diamond is 2.42 |
| `dispersion` | `9` | The colour split. 1 is window glass |
| `sun` | `[0.62, 0.74]` | The slope of the light: px to the right and px down, for each px to the wall |
| `pearl` | `1` | The strength of the pearl layer. 0 is plain glass |
| `flow` | `1` | The height of the waves. 0 is still water |
| `brush` | `0.66` | How much the light follows the strokes, from 0 to 1 |
| `shade` | `0.9` | How much of the sun the window frame stops, from 0 to 1 |
