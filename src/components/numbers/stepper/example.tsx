import { Glass, Stepper } from "luminance";
import { useState } from "react";

export default function StepperExample() {
  const [copy_count, set_copy_count] = useState(1);
  return (
    <Glass variant="regular" className="card field">
      Copies
      <span className="row">
        {copy_count}
        <Stepper aria-label="Copies" min={1} max={99} value={copy_count} onValueChange={set_copy_count} />
      </span>
    </Glass>
  );
}
