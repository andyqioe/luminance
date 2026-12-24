import { Button } from "luminance";
import { Plus } from "lucide-react";

export default function ButtonExample() {
  return (
    <div className="stack">
      <div className="row">
        <Button>Cancel</Button>
        <Button variant="filled">Continue</Button>
        <Button destructive>Delete</Button>
        <Button disabled>Unavailable</Button>
      </div>
      <div className="row">
        <Button icon={<Plus />}>New note</Button>
        <Button icon={<Plus />} aria-label="Add" />
        <Button variant="filled" loading>
          Saving
        </Button>
      </div>
      <div className="row">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
      </div>
    </div>
  );
}
