import { useEffect, useState } from "react";

const REFRACTION_ATTRIBUTE = "data-glisse-refraction";

/** Keeps the refraction of the page: true when the glass bends and splits the light. */
export function useRefraction(): [boolean, (is_on: boolean) => void] {
  const [is_refracted, set_refracted] = useState(true);
  useEffect(() => document.documentElement.setAttribute(REFRACTION_ATTRIBUTE, is_refracted ? "on" : "off"), [is_refracted]);
  return [is_refracted, set_refracted];
}
