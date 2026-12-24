import { Glass } from "luminance";

const PANE_STYLE = { borderRadius: "var(--radius-card)", padding: "var(--space-5)" };

export default function GlassExample() {
  return (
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
  );
}
