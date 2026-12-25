Shows with light that the app listens or thinks.

This component is an addition to Glisse. It paints light on the page behind a glass surface. The light is soft at each side, so it becomes a part of the background.

## States

| State | Light | Movement |
| --- | --- | --- |
| `AuraState.IDLE` | None | None |
| `AuraState.LISTENING` | Warm, as the last sun, and near the glass | It grows with the voice, and waves go around the glass |
| `AuraState.THINKING` | One thin, cool line around the full edge, as light in water | A bright part runs through the line, and a light goes over the text |

The two active states differ in colour, in width and in movement. So a person can tell them apart without the text, and also when the screen is small.

## Use

- Use it on the one surface where a person speaks to the app, such as a prompt field.
- Set `LISTENING` while the microphone is on. Give the loudness of the voice in `level`, about 20 times each second. The component makes the changes smooth.
- Set `THINKING` while the app prepares an answer.
- Set `IDLE` at all other times. The light goes away.
- Do not use it as a decoration.
- Keep about 35 px free around the glass. The light can go over that space.

## Supply

- One glass surface in `children`, with `borderRadius: "inherit"`.
- The corner of that surface in `radius`.
- A text with `role="status"` that tells the state. Light alone is not sufficient.

## Behaviour

- It works in all current browsers, also on a phone.
- When a person asks the system for less motion, both lights are still. The warm light still follows the voice, and the line has the same strength at each place.
- When the app is idle, it uses nothing.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `radius` | `number` in px | required |
| `state` | `AuraState` | `AuraState.IDLE` |
| `level` | `number` from 0 to 1 | `0` |

## Change the light

The size, the strength, the speed and the colours of both lights are tokens. The names start with `aura_voice_` for the app that listens, and with `aura_think_` or `aura_thought_` for the app that thinks. Set them for the full app, or for one `Aura`:

```css
.prompt {
  --aura_voice_size: 20;
  --aura_think_time: 5;
}
```

| Token | Usual value | What it changes |
| --- | --- | --- |
| `aura_voice_size`, `aura_voice_growth` | `14`, `16` | The size of the warm light, and what a loud voice adds, in px |
| `aura_voice_1` to `aura_voice_4` | orange to coral | Its colours, in the order around the glass |
| `aura_think_size` | `12` | The width of the cool line, in px |
| `aura_think_tail`, `aura_think_rest` | `0.34`, `0.12` | The length of the bright part, and the strength of the rest of the line |
| `aura_think_time` | `3.6` | The time of one turn, in seconds |

The studio in the gallery has a slider for each one.
