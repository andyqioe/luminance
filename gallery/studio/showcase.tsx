import { Button, Glass, Progress, Slider, Switch, type DaylightMood } from "luminance";
import { Plus } from "lucide-react";
import type { ReactElement } from "react";
import { capitalize } from "../../design/catalog";
import DialogExample from "../../src/components/overlays/dialog/example";
import AuraExample from "../../src/components/status/aura/example";
import FluidExample from "../../src/components/surfaces/fluid/example";

function SampleCard(): ReactElement {
  return (
    <Glass variant="regular" className="card stack">
      <label className="field">
        Follow the sun
        <Switch defaultChecked />
      </label>
      <label>
        Warmth
        <Slider aria-label="Warmth" defaultValue={62} />
      </label>
      <Progress aria-label="Sunset" value={0.4} />
    </Glass>
  );
}

/** One of each kind of glass on the wall, so a person sees what each number does. */
export function Showcase({ mood }: { mood: DaylightMood }): ReactElement {
  return (
    <div className="showcase">
      <h1 className="showcase_title">
        {capitalize(mood)}
        <Glass variant="clear" interactive className="showcase_lens" aria-hidden="true" />
      </h1>
      <div className="row">
        <Button size="lg" variant="filled">
          Continue
        </Button>
        <Button size="lg">Cancel</Button>
        <Button size="lg" icon={<Plus />} aria-label="Add" />
        <DialogExample />
      </div>
      <FluidExample />
      <SampleCard />
      <AuraExample />
    </div>
  );
}
