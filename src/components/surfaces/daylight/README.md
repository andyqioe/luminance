Puts a painted wall behind a window, with sunlight on it that comes through moving water.

This component is an addition to Glisse. It is only the background: it does not change the components on it. Their glass blurs and bends the wall, as it does with a picture.

## What it calculates

Each picture follows the way of the light. All steps run on the graphics processor.

| Step | Law |
| --- | --- |
| **Water** | The wave equation moves the ripples. Long waves have the speed that gravity and surface tension give them. |
| **Refraction** | Snell's law bends each ray where it goes into the water and where it comes out. |
| **Colours** | Cauchy's equation gives each wavelength its own index of refraction. Seven slices of the spectrum come together with the CIE 1931 curves. |
| **Light on the wall** | A net of beams goes through the water. Where the water makes a beam narrow, its light becomes strong. |
| **The low sun** | In the sunset, a second light shines near the bottom of the view. It becomes weaker with the distance, as the light of a long lamp near a wall. |
| **The wall** | Red light goes farther into the wall than blue light. So the edge of a bright place is coral. |

The laws are real, but the colour split is about 12 times that of water. With the real amount, the light shows almost no colour.

The wall is a painting. Many strokes of a brush cover it, and the light follows the strokes.

## Use

- Use one `Daylight`, around the full window. A `Daylight` in another one does not make a second wall. Its tokens change the light of the outer one until it goes away.
- Put small text on glass. Only a title can be directly on the wall.
- Select a look for the app, not for each view.

## Supply

- The stylesheet of Luminance. The theme decides the time of the day: light is day, and dark is dusk.
- `--daylight_still` in the stylesheet of the app, if you have a still picture for computers without a graphics processor. The value is a CSS `background`. Without it, they show the pale colours of the light.

## Behaviour

- The pointer makes ripples on the water.
- The water moves at 30 pictures a second, and at the full speed of the screen while there are ripples. It stops when the page is hidden. Set `daylight_flow` to 0 to stop it.
- With `is_still`, there is one picture, and a new one only after a change of the size, the theme or a token. Between them, the graphics processor is free. Use it on a page with many Daylights, such as a design canvas or a list of previews.
- When a person asks the system for less motion, the water is still.
- When the computer is slow, the picture gets fewer pixels. When it is much too slow, or has no graphics processor or no WebGL 2, a still picture stays.

## Props

It accepts all props of a `<div>`, and this one:

| Prop | Type | Default |
| --- | --- | --- |
| `is_still` | `boolean` | `false` |

## Change the wall

Each number and each colour of the wall is a token. Set them for the full app, or in the `style` of one `Daylight`:

```css
:root {
  --daylight_flow: 0.8;
  --daylight_paint_1: #e4ddea;
}
```

The numbers that differ between the two themes have two tokens: the name ends with `_day` for the light theme, and with `_dusk` for the dark theme.

| Token | Usual value | What it changes |
| --- | --- | --- |
| `daylight_flow` | `1.85` | The height of the waves. 0 is still water |
| `daylight_dispersion` | `9` | The colour split. 0.7 is real water |
| `daylight_reach_px` | `300` | The space between the water and the wall. More space gives stronger lines of light |
| `daylight_sun_right`, `daylight_sun_down` | `0.62`, `0.74` | The slope of the sunlight, in px for each px to the wall |
| `daylight_shade` | `0.9` | How much of the sun the window frame stops, from 0 to 1 |
| `daylight_glow_height`, `daylight_glow_spread` | `0.92`, `0.115` | The place and the size of the low sun, as a share of the view |
| `daylight_brush` | `0.66` | How much the light follows the strokes, from 0 to 1 |
| `daylight_exposure` | `1` | The brightness of the full picture |

The studio in the gallery has a slider for each one. The looks `pearl`, `blossom` and `citrus` are ready sets of these tokens: `<html data-look="pearl">`.
