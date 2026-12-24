import { Button, Input, Modal, Select, Switch } from "luminance";
import { useState } from "react";
import type { ExampleProps } from "../../../../design/example";

const TEMPLATES = [
  { value: "blank", label: "Blank" },
  { value: "kanban", label: "Board" },
];

export default function ModalExample({ starts_open = false }: ExampleProps) {
  const [is_open, set_open] = useState(starts_open);
  return (
    <>
      <Button onClick={() => set_open(true)}>New project…</Button>
      <Modal size="md" open={is_open} onOpenChange={set_open}>
        <Modal.Header>
          <Modal.Title>New project</Modal.Title>
          <Modal.Close />
        </Modal.Header>
        <Modal.Body className="stack">
          <Input aria-label="Name" placeholder="Name" style={{ maxWidth: "none" }} />
          <label className="field">
            Template
            <Select items={TEMPLATES} />
          </label>
          <label className="field">
            Share with my team
            <Switch defaultChecked />
          </label>
        </Modal.Body>
        <Modal.Footer>
          <Modal.Close>Cancel</Modal.Close>
          <Modal.Close variant="filled">Create</Modal.Close>
        </Modal.Footer>
      </Modal>
    </>
  );
}
