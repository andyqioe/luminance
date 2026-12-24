Asks one question or gives one message, and stops the page until the person answers.

## Use

- Use a dialog to confirm an action that a person cannot undo.
- Use a `Modal` when the person must fill in a form.
- Set `dismissible={false}` when the person must select an answer.
- Do not set a `z-index`. The browser puts the dialog above the page.

## Supply

- A `title` that is a question or a fact, in one line.
- A `description` that tells the result of the action.
- The buttons in `actions`. Put the primary button last. Its label repeats the verb in the title.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `open`, `defaultOpen` | `boolean` | `false` |
| `onOpenChange` | `(open: boolean) => void` | |
| `title`, `description`, `actions` | `ReactNode` | |
| `dismissible` | `boolean` | `true` |
