import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { find_mood, FIRST_LOOK, write_look, type Look } from "./look";

/** Keeps the look between two visits. */

const STORAGE_KEY = "luminance_look";
/** The gallery sends the first event after each change, and opens the look of the second one. A page around it can use them. */
const CHANGE_EVENT = "look_change";
const OPEN_EVENT = "look_open";

function parse_look(text: string): Look {
  const { mood, changes = {} } = JSON.parse(text) as Partial<Look>;
  const known_mood = find_mood(mood);
  return known_mood ? { mood: known_mood, changes } : FIRST_LOOK;
}

function open_look(): Look {
  try {
    return parse_look(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return FIRST_LOOK;
  }
}

function store_look(text: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, text);
  } catch {
    // Some pages cannot use the storage of the browser. Then the look goes away with the page.
  }
}

export function useLook(): [Look, Dispatch<SetStateAction<Look>>] {
  const [look, set_look] = useState(open_look);
  const saved_ref = useRef(look);

  useEffect(() => {
    if (look === saved_ref.current) return;
    saved_ref.current = look;
    const text = write_look(look);
    store_look(text);
    dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: text }));
  }, [look]);

  useEffect(() => {
    const open_other = (event: Event): void => set_look(parse_look((event as CustomEvent<string>).detail));
    addEventListener(OPEN_EVENT, open_other);
    return () => removeEventListener(OPEN_EVENT, open_other);
  }, []);

  return [look, set_look];
}
