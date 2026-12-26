import { Checkbox, Glass } from "luminance";

export default function CheckboxExample() {
  return (
    <Glass variant="regular" className="card stack">
      <label className="row">
        <Checkbox defaultChecked /> Show hidden files
      </label>
      <label className="row">
        <Checkbox /> Show file extensions
      </label>
      <label className="row">
        <Checkbox indeterminate /> Apply to all folders
      </label>
    </Glass>
  );
}
