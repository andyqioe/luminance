import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { FIRST_DESIGN, parse_design, type Design } from "./design";

/** Keeps the design between two visits. */

const STORAGE_KEY = "luminance_design";
/** The page sends the first event after each change, and opens the design of the second one. A page around it can use them. */
const CHANGE_EVENT = "design_change";
const OPEN_EVENT = "design_open";

function open_design(): Design {
  try {
    return parse_design(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return FIRST_DESIGN;
  }
}

function store_design(text: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, text);
  } catch {
    // Some pages cannot use the storage of the browser. Then the design goes away with the page.
  }
}

export function useDesign(): [Design, Dispatch<SetStateAction<Design>>] {
  const [design, set_design] = useState(open_design);
  const saved_ref = useRef(design);

  useEffect(() => {
    if (design === saved_ref.current) return;
    saved_ref.current = design;
    const text = JSON.stringify(design);
    store_design(text);
    dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: text }));
  }, [design]);

  useEffect(() => {
    const open_other = (event: Event): void => set_design(parse_design((event as CustomEvent<string>).detail));
    addEventListener(OPEN_EVENT, open_other);
    return () => removeEventListener(OPEN_EVENT, open_other);
  }, []);

  return [design, set_design];
}
