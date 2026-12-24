import { Glass, Spinner } from "luminance";

export default function SpinnerExample() {
  return (
    <Glass variant="regular" className="card row">
      <Spinner size="sm" />
      <Spinner size="md" />
      <Spinner size="lg" />
    </Glass>
  );
}
