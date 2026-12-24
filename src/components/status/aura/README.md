Shows with light that the app listens or thinks.

This component is an addition to Glisse. It puts pale, split light behind the edge of a glass surface, and the glass bends that light. The centre stays clear, so text stays easy to read.

## Use

- Use it on the one surface where a person speaks to the app, such as a prompt field.
- Set `AuraState.LISTENING` while the microphone is on. Give the loudness of the voice in `level`.
- Set `AuraState.THINKING` while the app prepares an answer. The light turns faster.
- Set `AuraState.IDLE` at all other times. The light goes away.
- Do not use it as a decoration. Only this component and the edge of the glass add colour.

## Supply

- One glass surface in `children`, with `borderRadius: "inherit"`.
- The corner of that surface in `radius`.
- A text with `role="status"` that tells the state. Light alone is not sufficient.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `radius` | `number` in px | required |
| `state` | `AuraState` | `AuraState.IDLE` |
| `level` | `number` from 0 to 1 | `0` |
