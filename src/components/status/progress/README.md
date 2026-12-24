Shows how much of a task is complete.

## Use

- Use it for a task that takes more than 2 seconds.
- Give a `value` from 0 to `max`. The default `max` is 1, so 0.4 is 40%.
- Do not give a `value` when you do not know how long the task takes.

## Supply

- An `aria-label` that names the task.
- A text adjacent to the bar that tells what occurs, if the task is long.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `value` | `number` | |
| `max` | `number` | `1` |
