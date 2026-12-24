import { Glass, Switch } from "luminance";
import { useState } from "react";

const PANE_STYLE = { borderRadius: "var(--radius-card)", padding: "var(--space-5)" };

export default function GlassExample() {
  const [is_refracted, set_refracted] = useState(true);
  return (
    <div className="stack" data-glisse-refraction={is_refracted ? "on" : "off"}>
      <div className="row">
        <Glass style={PANE_STYLE}>Base</Glass>
        <Glass variant="regular" style={PANE_STYLE}>
          Regular
        </Glass>
        <Glass variant="clear" style={PANE_STYLE}>
          <strong>Clear</strong>
        </Glass>
        <Glass interactive style={PANE_STYLE}>
          Interactive
        </Glass>
      </div>
      <label className="row">
        <Switch checked={is_refracted} onCheckedChange={set_refracted} />
        Refraction
      </label>
    </div>
  );
}
