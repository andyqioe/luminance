import { SegmentedControl } from "luminance";

const RANGES = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function SegmentedControlExample() {
  return <SegmentedControl aria-label="Range" defaultValue="week" items={RANGES} />;
}
