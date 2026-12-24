import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, type HTMLAttributes, type ReactElement, type RefObject } from "react";
import { FluidStage, SPILL_PX, type StageNodes } from "./stage";

export type FluidProps = HTMLAttributes<HTMLDivElement>;

const BEND_PX = 34;
const DISPERSION = 0.22;

/** Each colour of light bends by a different amount. The matrix keeps one colour. */
const COLOR_PASSES = [
  { name: "red", bend_px: BEND_PX * (1 - DISPERSION), matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "green", bend_px: BEND_PX, matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "blue", bend_px: BEND_PX * (1 + DISPERSION), matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
];

function BendFilter({ filter_id, maps_ref }: { filter_id: string; maps_ref: RefObject<SVGFEImageElement | null> }): ReactElement {
  return (
    <svg className="fluid_filter" width="0" height="0" aria-hidden="true">
      <filter id={filter_id} filterUnits="userSpaceOnUse" x="0" y="0" width="9999" height="9999" colorInterpolationFilters="sRGB">
        <feImage ref={maps_ref} x="0" y="0" preserveAspectRatio="none" result="map" />
        {COLOR_PASSES.map(({ name, bend_px }) => (
          <feDisplacementMap key={name} in="SourceGraphic" in2="map" scale={bend_px * 2} xChannelSelector="R" yChannelSelector="G" result={`${name}_bent`} />
        ))}
        {COLOR_PASSES.map(({ name, matrix }) => (
          <feColorMatrix key={name} in={`${name}_bent`} values={matrix} result={name} />
        ))}
        <feBlend in="red" in2="green" mode="screen" result="red_green" />
        <feBlend in="red_green" in2="blue" mode="screen" />
      </filter>
    </svg>
  );
}

/** Only Chromium has this property. Other browsers show the water without the bend. */
const can_bend = (): boolean => "userAgentData" in navigator;

/** Makes one body of water from its children. Each child is a drop. */
export function Fluid({ children, className = "", ...div_props }: FluidProps): ReactElement {
  const filter_id = `fluid_${useId().replaceAll(/\W/g, "")}`;
  const root_ref = useRef<HTMLDivElement>(null);
  const body_ref = useRef<HTMLSpanElement>(null);
  const light_ref = useRef<HTMLCanvasElement>(null);
  const shadow_ref = useRef<HTMLCanvasElement>(null);
  const maps_ref = useRef<SVGFEImageElement>(null);
  const stage_ref = useRef<FluidStage>(null);

  useLayoutEffect(() => {
    const nodes = {
      root: root_ref.current,
      body: body_ref.current,
      light: light_ref.current,
      shadow: shadow_ref.current,
      maps: maps_ref.current,
    };
    if (Object.values(nodes).includes(null)) return;
    body_ref.current?.setAttribute("data-bends", String(can_bend()));
    const stage = new FluidStage(nodes as StageNodes);
    stage_ref.current = stage;
    return () => stage.dispose();
  }, []);

  // The children can change place at each render.
  useEffect(() => stage_ref.current?.sync());

  const spill = { inset: -SPILL_PX };
  return (
    <div {...div_props} ref={root_ref} className={`fluid ${className}`.trimEnd()}>
      <BendFilter filter_id={filter_id} maps_ref={maps_ref} />
      <canvas ref={shadow_ref} className="fluid_layer" style={{ left: -SPILL_PX, top: -SPILL_PX }} aria-hidden="true" />
      <span ref={body_ref} className="fluid_layer fluid_body" style={{ ...spill, "--fluid_bend": `url(#${filter_id})` } as object} aria-hidden="true">
        <canvas ref={light_ref} className="fluid_light" />
      </span>
      {Children.toArray(children).map((child, index) => (
        <div key={isValidElement(child) ? child.key : index} className="fluid_drop">
          {child}
        </div>
      ))}
    </div>
  );
}
