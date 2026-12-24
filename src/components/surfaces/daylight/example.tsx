import { Button, Daylight, DaylightMood, Glass, SegmentedControl, Slider } from "luminance";
import { Plus } from "lucide-react";
import { useState, type CSSProperties, type PointerEvent, type ReactElement } from "react";

const MOODS = [
  { value: DaylightMood.PEARL, label: "Pearl" },
  { value: DaylightMood.BLOSSOM, label: "Blossom" },
  { value: DaylightMood.CITRUS, label: "Citrus" },
];

/** The part of the optics that the sliders change, each from 0 to 100. */
interface Levels {
  colors: number;
  pearl: number;
  water: number;
  sun: number;
}

const LEVEL_NAMES: { key: keyof Levels; label: string }[] = [
  { key: "colors", label: "Colour split" },
  { key: "pearl", label: "Pearl" },
  { key: "water", label: "Water" },
  { key: "sun", label: "Sun" },
];

const FIRST_LEVELS: Levels = { colors: 45, pearl: 45, water: 45, sun: 50 };
const SCENE_STYLE: CSSProperties = { position: "relative", width: "100%", minHeight: 470, flex: "1 0 auto", borderRadius: "var(--radius-card)" };
const PANEL_STYLE: CSSProperties = { position: "absolute", right: 24, bottom: 24, width: 250 };
const ORB_STYLE: CSSProperties = { width: 168, height: 168, borderRadius: "50%" };
const SLAB_STYLE: CSSProperties = { width: 190, height: 116, borderRadius: 36 };

/** Changes the levels to physical values. The middle of each slider is near the default. */
function find_optics({ colors, pearl, water, sun }: Levels) {
  const angle = ((sun - 50) / 50) * 1.1 + 0.87;
  return { dispersion: colors / 5, pearl: pearl / 45, flow: water / 45, sun: [Math.cos(angle) * 0.96, Math.sin(angle) * 0.96] as [number, number] };
}

/** A person can move this glass, and see how its light moves. */
function LooseGlass({ left, top, style, is_lens }: { left: string; top: number; style: CSSProperties; is_lens?: boolean }): ReactElement {
  const [place, set_place] = useState({ x: 0, y: 0 });
  const [grip, set_grip] = useState({ x: 0, y: 0 });

  const take = (event: PointerEvent<HTMLDivElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    set_grip({ x: event.clientX - place.x, y: event.clientY - place.y });
  };
  const move = (event: PointerEvent<HTMLDivElement>): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    set_place({ x: event.clientX - grip.x, y: event.clientY - grip.y });
  };

  return (
    <div
      style={{ position: "absolute", left, top, translate: `${place.x}px ${place.y}px`, cursor: "grab", touchAction: "none" }}
      onPointerDown={take}
      onPointerMove={move}
    >
      <Glass variant="clear" data-lens={is_lens || undefined} style={style} />
    </div>
  );
}

export default function DaylightExample(): ReactElement {
  const [mood, set_mood] = useState(DaylightMood.PEARL);
  const [levels, set_levels] = useState(FIRST_LEVELS);
  const pick_mood = (value: string): void => set_mood(MOODS.find((item) => item.value === value)?.value ?? DaylightMood.PEARL);

  return (
    <Daylight mood={mood} optics={find_optics(levels)} style={SCENE_STYLE}>
      <LooseGlass left="38%" top={96} style={ORB_STYLE} is_lens />
      <LooseGlass left="7%" top={222} style={SLAB_STYLE} />
      <div className="row" style={{ position: "absolute", left: 24, top: 24 }}>
        <SegmentedControl aria-label="Mood" items={MOODS} value={mood} onValueChange={pick_mood} />
      </div>
      <div className="row" style={{ position: "absolute", left: 24, bottom: 24 }}>
        <Button size="lg" variant="filled">
          Continue
        </Button>
        <Button size="lg">Cancel</Button>
        <Button size="lg" icon={<Plus />} aria-label="Add" />
      </div>
      <Glass variant="regular" className="card stack" style={PANEL_STYLE}>
        {LEVEL_NAMES.map(({ key, label }) => (
          <label key={key} style={{ font: "var(--type-control)" }}>
            {label}
            <Slider aria-label={label} value={levels[key]} onValueChange={(level) => set_levels({ ...levels, [key]: level })} />
          </label>
        ))}
      </Glass>
    </Daylight>
  );
}
