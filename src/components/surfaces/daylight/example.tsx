import { Button, Daylight, Glass, SegmentedControl, Slider } from "luminance";
import { Plus } from "lucide-react";
import { useState, type CSSProperties, type ReactElement } from "react";

const LOOKS = [
  { value: "sunset", label: "Sunset" },
  { value: "pearl", label: "Pearl" },
  { value: "blossom", label: "Blossom" },
  { value: "citrus", label: "Citrus" },
];

/** Each slider changes one token of the wall. */
const TOKENS = [
  { name: "--daylight_flow", label: "Waves", most: 4, usual: 1.85 },
  { name: "--daylight_dispersion", label: "Colour split", most: 30, usual: 9 },
  { name: "--daylight_shade", label: "Shade", most: 1, usual: 0.9 },
  { name: "--daylight_brush", label: "Brush", most: 1, usual: 0.66 },
];

export default function DaylightExample(): ReactElement {
  const [look, set_look] = useState("sunset");
  const [numbers, set_numbers] = useState<Record<string, number>>({});

  return (
    <Daylight data-look={look} style={numbers as CSSProperties} className="lab">
      <SegmentedControl aria-label="Look" items={LOOKS} value={look} onValueChange={set_look} />
      <div className="row">
        <Button size="lg" variant="filled">
          Continue
        </Button>
        <Button size="lg">Cancel</Button>
        <Button size="lg" icon={<Plus />} aria-label="Add" />
      </div>
      <Glass variant="regular" className="card stack">
        {TOKENS.map(({ name, label, most, usual }) => (
          <label key={name} style={{ fontSize: 13, lineHeight: "16px" }}>
            {label}
            <Slider
              aria-label={label}
              max={most}
              step={most / 100}
              value={numbers[name] ?? usual}
              onValueChange={(number) => set_numbers({ ...numbers, [name]: number })}
            />
          </label>
        ))}
      </Glass>
    </Daylight>
  );
}
