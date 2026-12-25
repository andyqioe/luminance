import { Button, Glass, Progress, Slider, Switch } from "luminance";
import { Plus } from "lucide-react";
import type { ReactElement } from "react";
import DialogExample from "../../src/components/overlays/dialog/example";
import AuraExample from "../../src/components/status/aura/example";
import FluidExample from "../../src/components/surfaces/fluid/example";
import { Guide } from "./guide";
import start_text from "./start.md?raw";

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
export function Overview(): ReactElement {
  return (
    <>
      <h1 className="overview_title">
        Luminance
        <Glass variant="clear" interactive className="overview_lens" aria-hidden="true" />
      </h1>
      <p className="wall_line">Glass controls on a painted wall, in the last sun.</p>
      <div className="overview_samples">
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
      <Guide text={start_text} />
    </>
  );
}
