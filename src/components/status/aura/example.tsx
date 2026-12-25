import { Aura, AuraState, Glass, SegmentedControl } from "luminance";
import { Mic } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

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

const SAMPLE_MS = 50;
const QUIET_LEVEL = 0.08;

/** The loudness of a person who speaks: short sounds, in sentences with a pause between them. An app uses its microphone here. */
function find_level(time_s: number): number {
  const sentence = Math.max(0, Math.sin(time_s * 1.1) + 0.45) / 1.45;
  const sound = 0.55 + 0.45 * Math.sin(time_s * 9.5) * Math.sin(time_s * 4.3 + 1);
  return QUIET_LEVEL + (1 - QUIET_LEVEL) * sentence * sound;
}

/** Only this part renders again when the voice changes. */
function VoiceAura({ state, children }: { state: AuraState; children: ReactNode }) {
  const [level, set_level] = useState(QUIET_LEVEL);
  useEffect(() => {
    if (state !== AuraState.LISTENING) return;
    const start_ms = performance.now();
    const timer = setInterval(() => set_level(find_level((performance.now() - start_ms) / 1000)), SAMPLE_MS);
    return () => clearInterval(timer);
  }, [state]);
  return (
    <Aura state={state} level={level} radius={28} style={{ width: 380, maxWidth: "100%" }}>
      {children}
    </Aura>
  );
}

export default function AuraExample() {
  const [state, set_state] = useState(AuraState.LISTENING);
  return (
    <div className="stack" style={{ justifyItems: "center", gap: 36 }}>
      <VoiceAura state={state}>
        <Glass variant="clear" className="field" style={{ height: 56, padding: "0 var(--space-5)", borderRadius: "inherit" }}>
          <span role="status">{PROMPTS[state]}</span>
          <Mic size={20} aria-hidden />
        </Glass>
      </VoiceAura>
      <SegmentedControl
        aria-label="State"
        items={STATES}
        value={state}
        onValueChange={(value) => set_state(STATES.find((item) => item.value === value)?.value ?? AuraState.IDLE)}
      />
    </div>
  );
}
