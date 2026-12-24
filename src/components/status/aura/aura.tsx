import type { CSSProperties, HTMLAttributes, ReactElement } from "react";

export enum AuraState {
  IDLE = "idle",
  LISTENING = "listening",
  THINKING = "thinking",
}

export interface AuraProps extends HTMLAttributes<HTMLDivElement> {
  state?: AuraState;
  /** The loudness of the voice, from 0 to 1. It moves the light while the state is `LISTENING`. */
  level?: number;
  /** The corner of the glass in px. The light follows it. */
  radius: number;
}

/** Puts split light behind the edge of a glass surface. The glass bends the light. */
export function Aura({
  state = AuraState.IDLE,
  level = 0,
  radius,
  className = "",
  style,
  children,
  ...div_props
}: AuraProps): ReactElement {
  const aura_style = { ...style, "--aura_level": level, "--aura_radius": `${radius}px` } as CSSProperties;
  return (
    <div {...div_props} className={`aura ${className}`.trimEnd()} data-state={state} style={aura_style}>
      <span className="aura_light aura_halo" aria-hidden="true" />
      <span className="aura_light aura_edge" aria-hidden="true" />
      {children}
    </div>
  );
}
