## Make it yours

Each number of this design system is a token. The Studio has a slider or a colour for each one.

1. Select a look, and move the sliders. This page changes at once, and it keeps your design.
2. Press **Copy styles**. You get your design as one stylesheet.
3. Save it in your app as `look.css`, and import it after the styles of Luminance.

```sh
npm install github:andyqioe/luminance
```

```tsx
import "luminance/styles.css";
import "./look.css";
import { Button, Daylight } from "luminance";

<Daylight>
  <Button variant="filled">Continue</Button>
</Daylight>;
```

To use one of the ready looks without a stylesheet of your own, set its name on the page: `<html data-look="pearl">`.
