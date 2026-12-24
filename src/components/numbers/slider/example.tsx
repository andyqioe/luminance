import { Glass, Slider } from "luminance";

export default function SliderExample() {
  return (
    <Glass variant="regular" className="card stack">
      <Slider aria-label="Volume" defaultValue={40} />
      <Slider aria-label="Brightness" defaultValue={70} disabled />
    </Glass>
  );
}
