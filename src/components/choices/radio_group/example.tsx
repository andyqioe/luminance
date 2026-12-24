import { Glass, RadioGroup } from "luminance";

const PAGE_RANGES = [
  { value: "all", label: "All 12 pages" },
  { value: "current", label: "This page" },
  { value: "selection", label: "Selection", disabled: true },
];

export default function RadioGroupExample() {
  return (
    <Glass variant="regular" className="card">
      <RadioGroup aria-label="Pages" defaultValue="all" items={PAGE_RANGES} />
    </Glass>
  );
}
