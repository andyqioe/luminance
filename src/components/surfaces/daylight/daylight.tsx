import { createContext, useContext, useEffect, useMemo, useRef, type HTMLAttributes, type ReactElement } from "react";
import { DaylightStage } from "./stage";

export interface DaylightProps extends HTMLAttributes<HTMLDivElement> {
  /** Makes one picture, and a new one only after a change of the size or of a token. Between them, the graphics processor is free. */
  is_still?: boolean;
}

/** Gives the wall an element with other tokens. Without an element, the wall has its own tokens again. */
type LendTokens = (element: Element | undefined) => void;

const StageContext = createContext<LendTokens | undefined>(undefined);

/** Puts a painted wall behind its content. The graphics processor sends sunlight through moving water to that wall. */
export function Daylight({ is_still = false, ...div_props }: DaylightProps): ReactElement {
  const lend_tokens = useContext(StageContext);
  if (lend_tokens) return <LentLight {...div_props} lend_tokens={lend_tokens} />;
  return <OwnLight {...div_props} is_still={is_still} />;
}

/** There is one sun. So a Daylight in another one has no wall of its own, but its tokens change the light of the outer one. */
function LentLight({ lend_tokens, ...div_props }: HTMLAttributes<HTMLDivElement> & { lend_tokens: LendTokens }): ReactElement {
  const root_ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    lend_tokens(root_ref.current ?? undefined);
    return () => lend_tokens(undefined);
  }, [lend_tokens]);
  return <div {...div_props} ref={root_ref} />;
}

function OwnLight({ is_still, children, className = "", ...div_props }: HTMLAttributes<HTMLDivElement> & { is_still: boolean }): ReactElement {
  const root_ref = useRef<HTMLDivElement>(null);
  const view_ref = useRef<HTMLDivElement>(null);
  const stage_ref = useRef<DaylightStage>(null);
  const lent_ref = useRef<Element>(undefined);

  const lend_tokens = useMemo((): LendTokens => {
    return (element) => {
      lent_ref.current = element;
      stage_ref.current?.borrow_tokens(element);
    };
  }, []);

  useEffect(() => {
    if (!root_ref.current || !view_ref.current) return;
    const stage = new DaylightStage(root_ref.current, view_ref.current, is_still);
    stage.borrow_tokens(lent_ref.current);
    stage_ref.current = stage;
    return () => {
      stage.dispose();
      stage_ref.current = null;
    };
  }, [is_still]);

  return (
    <div {...div_props} ref={root_ref} className={`daylight ${className}`.trimEnd()}>
      <div className="daylight_wall" aria-hidden="true">
        <div ref={view_ref} className="daylight_view" />
      </div>
      <StageContext.Provider value={lend_tokens}>{children}</StageContext.Provider>
    </div>
  );
}
