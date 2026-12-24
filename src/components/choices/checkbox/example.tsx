import { Checkbox, Glass } from "luminance";

export default function CheckboxExample() {
  return (
    <Glass variant="regular" className="card stack">
      <label>
        <Checkbox defaultChecked /> Show hidden files
      </label>
      <label>
        <Checkbox /> Show file extensions
      </label>
      <label>
        <Checkbox indeterminate /> Apply to all folders
      </label>
    </Glass>
  );
}
