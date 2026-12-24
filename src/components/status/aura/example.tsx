import { Aura, AuraState, Glass, SegmentedControl } from "luminance";
import { Mic } from "lucide-react";
import { useState } from "react";

const STATES = [
  { value: AuraState.IDLE, label: "Idle" },
  { value: AuraState.LISTENING, label: "Listening" },
  { value: AuraState.THINKING, label: "Thinking" },
];

const PROMPTS: Record<AuraState, string> = {
  [AuraState.IDLE]: "Ask anything",
  [AuraState.LISTENING]: "Listening…",
  [AuraState.THINKING]: "Thinking…",
};

const VOICE_LEVEL = 0.6;

export default function AuraExample() {
  const [state, set_state] = useState(AuraState.LISTENING);
  return (
    <div className="stack" style={{ justifyItems: "center", gap: 36 }}>
      <Aura state={state} level={VOICE_LEVEL} radius={28} style={{ width: 380, maxWidth: "100%" }}>
        <Glass variant="clear" className="field" style={{ height: 56, padding: "0 var(--space-5)", borderRadius: "inherit" }}>
          <span role="status">{PROMPTS[state]}</span>
          <Mic size={20} aria-hidden />
        </Glass>
      </Aura>
      <SegmentedControl
        aria-label="State"
        items={STATES}
        value={state}
        onValueChange={(value) => set_state(STATES.find((item) => item.value === value)?.value ?? AuraState.IDLE)}
      />
    </div>
  );
}
