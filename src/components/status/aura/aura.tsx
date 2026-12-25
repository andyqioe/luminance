import { useEffect, useRef, type HTMLAttributes, type ReactElement } from "react";
import { AuraStage } from "./stage";
import { AuraState } from "./state";

export interface AuraProps extends HTMLAttributes<HTMLDivElement> {
  state?: AuraState;
  /** The loudness of the voice, from 0 to 1. It moves the light while the state is `LISTENING`. */
  level?: number;
  /** The corner of the glass in px. The light follows it. */
  radius: number;
}

/** Puts light behind the edge of a glass surface. The voice moves a warm light, and a thin cool line runs around while the app thinks. */
export function Aura({ state = AuraState.IDLE, level = 0, radius, className = "", style, children, ...div_props }: AuraProps): ReactElement {
  const root_ref = useRef<HTMLDivElement>(null);
  const canvas_ref = useRef<HTMLCanvasElement>(null);
  const stage_ref = useRef<AuraStage>(null);

  useEffect(() => {
    if (!root_ref.current || !canvas_ref.current) return;
    const stage = new AuraStage(root_ref.current, canvas_ref.current);
    stage_ref.current = stage;
    return () => stage.dispose();
  }, []);

  useEffect(() => stage_ref.current?.show(state, level, radius), [state, level, radius]);

  return (
    <div {...div_props} ref={root_ref} className={`aura ${className}`.trimEnd()} data-state={state} style={{ ...style, borderRadius: radius }}>
      <canvas ref={canvas_ref} className="aura_light" width="0" height="0" aria-hidden="true" />
      {children}
    </div>
  );
}
