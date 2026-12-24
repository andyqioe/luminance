import { Button, Sheet, Switch } from "luminance";
import { useState } from "react";
import type { ExampleProps } from "../../../../design/example";

export default function SheetExample({ starts_open = false }: ExampleProps) {
  const [is_open, set_open] = useState(starts_open);
  const close_button = (
    <Button variant="filled" onClick={() => set_open(false)}>
      Done
    </Button>
  );
  return (
    <>
      <Button onClick={() => set_open(true)}>Share…</Button>
      <Sheet title="Share album" open={is_open} onOpenChange={set_open} action={close_button}>
        <div className="stack">
          <label className="field">
            Allow comments
            <Switch defaultChecked />
          </label>
          <label className="field">
            Allow downloads
            <Switch />
          </label>
        </div>
      </Sheet>
    </>
  );
}
