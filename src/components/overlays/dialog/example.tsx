import { Button, Dialog } from "luminance";
import { useState } from "react";
import type { ExampleProps } from "../../../../design/example";

export default function DialogExample({ starts_open = false }: ExampleProps) {
  const [is_open, set_open] = useState(starts_open);
  const close = () => set_open(false);
  return (
    <>
      <Button destructive onClick={() => set_open(true)}>
        Delete…
      </Button>
      <Dialog
        open={is_open}
        onOpenChange={set_open}
        title="Delete “Notes”?"
        description="You cannot undo this action."
        actions={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button destructive onClick={close}>
              Delete
            </Button>
          </>
        }
      />
    </>
  );
}
