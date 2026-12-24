import { Glass, Switch } from "luminance";

export default function SwitchExample() {
  return (
    <Glass variant="regular" className="card stack">
      <label className="field">
        Open at login
        <Switch defaultChecked />
      </label>
      <label className="field">
        Send notifications
        <Switch />
      </label>
      <label className="field">
        Sync with iCloud
        <Switch disabled />
      </label>
    </Glass>
  );
}
