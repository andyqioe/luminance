import { Button, Daylight, DaylightMood, Glass, SegmentedControl, Slider } from "luminance";
import { Plus } from "lucide-react";
import { useState, type ReactElement } from "react";

const MOODS = [
  { value: DaylightMood.SUNSET, label: "Sunset" },
  { value: DaylightMood.PEARL, label: "Pearl" },
  { value: DaylightMood.BLOSSOM, label: "Blossom" },
  { value: DaylightMood.CITRUS, label: "Citrus" },
];

/** The part of the optics that the sliders change, each from 0 to 100. */
interface Levels {
  water: number;
  colors: number;
  sun: number;
  shade: number;
}

const LEVEL_NAMES: { key: keyof Levels; label: string }[] = [
  { key: "water", label: "Water" },
  { key: "colors", label: "Colour split" },
  { key: "sun", label: "Sun" },
  { key: "shade", label: "Shade" },
];

const FIRST_LEVELS: Levels = { water: 50, colors: 45, sun: 50, shade: 90 };

/** Changes the levels to physical values. The first levels give the defaults. */
function find_optics({ water, colors, sun, shade }: Levels) {
  const angle = 0.87 + ((sun - 50) / 50) * 1.1;
  return { flow: water / 50, dispersion: colors / 5, shade: shade / 100, sun: [Math.cos(angle) * 0.96, Math.sin(angle) * 0.96] as [number, number] };
}

export default function DaylightExample(): ReactElement {
  const [mood, set_mood] = useState(DaylightMood.SUNSET);
  const [levels, set_levels] = useState(FIRST_LEVELS);
  const pick_mood = (value: string): void => set_mood(MOODS.find((item) => item.value === value)?.value ?? DaylightMood.SUNSET);

  return (
    <Daylight mood={mood} optics={find_optics(levels)} className="lab">
      <SegmentedControl aria-label="Mood" items={MOODS} value={mood} onValueChange={pick_mood} />
      <div className="row">
        <Button size="lg" variant="filled">
          Continue
        </Button>
        <Button size="lg">Cancel</Button>
        <Button size="lg" icon={<Plus />} aria-label="Add" />
      </div>
      <Glass variant="regular" className="card stack">
        {LEVEL_NAMES.map(({ key, label }) => (
          <label key={key} style={{ fontSize: 13, lineHeight: "16px" }}>
            {label}
            <Slider aria-label={label} value={levels[key]} onValueChange={(level) => set_levels({ ...levels, [key]: level })} />
          </label>
        ))}
      </Glass>
    </Daylight>
  );
}
