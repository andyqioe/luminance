import { createContext, useContext, useEffect, useMemo, useRef, type HTMLAttributes, type ReactElement } from "react";
import { DaylightMood, find_pigments, type DaylightLamp, type Pigment } from "./mood";
import { DEFAULT_OPTICS, DEFAULT_STROKES, type DaylightOptics, type DaylightStrokes } from "./optics";
import { DaylightStage, type Scene } from "./stage";

export interface DaylightProps extends HTMLAttributes<HTMLDivElement> {
  /** The colours of the wall and of its light. */
  mood?: DaylightMood;
  /** Changes to the light, the water and the film. The other numbers keep their defaults. */
  optics?: Partial<DaylightOptics>;
  /** Changes to the brush. The other numbers keep their defaults. */
  strokes?: Partial<DaylightStrokes>;
  /** Six colours in place of the colours of the mood. */
  pigments?: Pigment[];
  /** Colours of the light in place of those of the mood. */
  lamp?: Partial<DaylightLamp>;
  /** Makes one picture, and a new one only after a change of the size, the theme or the light. Between them, the graphics processor is free. */
  is_still?: boolean;
}

/** Changes the light of a stage. Without a scene, the stage has its own light again. */
type LendScene = (scene: Scene | undefined) => void;

const StageContext = createContext<LendScene | undefined>(undefined);

/** Puts a painted wall behind its content. The graphics processor sends sunlight through moving water to that wall. */
export function Daylight({ mood = DaylightMood.SUNSET, optics, strokes, pigments, lamp, is_still = false, ...div_props }: DaylightProps): ReactElement {
  const scene: Scene = {
    mood,
    optics: { ...DEFAULT_OPTICS, ...optics },
    strokes: { ...DEFAULT_STROKES, ...strokes },
    pigments: pigments ?? find_pigments(mood),
    lamp: { ...lamp },
  };
  const lend_scene = useContext(StageContext);
  if (lend_scene) return <LentLight {...div_props} scene={scene} lend_scene={lend_scene} />;
  return <OwnLight {...div_props} scene={scene} is_still={is_still} />;
}

interface LightProps extends HTMLAttributes<HTMLDivElement> {
  scene: Scene;
}

/** There is one sun. So a Daylight in another one has no wall of its own, but changes the light of the outer one. */
function LentLight({ scene, lend_scene, ...div_props }: LightProps & { lend_scene: LendScene }): ReactElement {
  useEffect(() => lend_scene(scene));
  useEffect(() => () => lend_scene(undefined), [lend_scene]);
  return <div {...div_props} />;
}

function OwnLight({ scene, is_still, children, className = "", ...div_props }: LightProps & { is_still: boolean }): ReactElement {
  const root_ref = useRef<HTMLDivElement>(null);
  const view_ref = useRef<HTMLDivElement>(null);
  const stage_ref = useRef<DaylightStage>(null);
  const own_ref = useRef(scene);
  const lent_ref = useRef<Scene>(undefined);

  const lend_scene = useMemo((): LendScene => {
    return (lent) => {
      lent_ref.current = lent;
      stage_ref.current?.set_scene(lent ?? own_ref.current);
    };
  }, []);

  useEffect(() => {
    if (!root_ref.current || !view_ref.current) return;
    const stage = new DaylightStage(root_ref.current, view_ref.current, lent_ref.current ?? own_ref.current, is_still);
    stage_ref.current = stage;
    return () => {
      stage.dispose();
      stage_ref.current = null;
    };
  }, [is_still]);

  useEffect(() => {
    own_ref.current = scene;
    stage_ref.current?.set_scene(lent_ref.current ?? scene);
  });

  return (
    <div {...div_props} ref={root_ref} className={`daylight ${className}`.trimEnd()}>
      <div className="daylight_wall" aria-hidden="true">
        <div ref={view_ref} className="daylight_view" />
      </div>
      <StageContext.Provider value={lend_scene}>{children}</StageContext.Provider>
    </div>
  );
}
