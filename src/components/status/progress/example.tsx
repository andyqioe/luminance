import { Glass, Progress } from "luminance";

export default function ProgressExample() {
  return (
    <Glass variant="regular" className="card stack">
      <Progress aria-label="Upload" value={0.4} />
      <Progress aria-label="Connection" />
    </Glass>
  );
}
