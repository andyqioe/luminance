import { Select } from "luminance";

const APPEARANCES = [
  { value: "auto", label: "Automatic" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export default function SelectExample() {
  return <Select aria-label="Appearance" items={APPEARANCES} />;
}
