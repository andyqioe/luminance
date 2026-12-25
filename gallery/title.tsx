import { SegmentedControl, Switch, TitleBar, ToolbarTitle, useSidebar, type ToolbarEntry } from "luminance";
import { PanelLeft, SlidersHorizontal } from "lucide-react";
import type { ReactElement } from "react";
import { APPEARANCE_ITEMS, type Appearance } from "./appearance";

export interface GalleryTitleProps {
  title: string;
  group: string;
  /** A part of the page is below the bar. */
  is_scrolled: boolean;
  has_studio: boolean;
  set_studio: (has_studio: boolean) => void;
  is_refracted: boolean;
  set_refracted: (is_refracted: boolean) => void;
  appearance: Appearance;
  set_appearance: (text: string) => void;
}

/** The bar at the top of the window: what is open, and the switches for the full page. */
export function GalleryTitle({ title, group, is_scrolled, has_studio, set_studio, ...props }: GalleryTitleProps): ReactElement {
  const { isMobile: is_narrow, toggleSidebar: toggle_pages } = useSidebar();
  const { is_refracted, set_refracted, appearance, set_appearance } = props;
  // A narrow window hides the sidebar, so a button opens it.
  const page_items: ToolbarEntry[] = is_narrow ? [[{ label: "Pages", icon: <PanelLeft />, onSelect: toggle_pages }]] : [];
  return (
    <TitleBar
      aria-label="Gallery"
      data-scrolled={is_scrolled}
      items={[
        ...page_items,
        <ToolbarTitle key="title" title={title} subtitle={group} />,
        "spacer",
        <label key="refraction" className="row title_refraction">
          Refraction
          <Switch checked={is_refracted} onCheckedChange={set_refracted} />
        </label>,
        [{ label: "Studio", icon: <SlidersHorizontal />, pressed: has_studio, onSelect: () => set_studio(!has_studio) }],
        <SegmentedControl
          key="appearance"
          className="title_appearance"
          aria-label="Appearance"
          items={APPEARANCE_ITEMS}
          value={appearance}
          onValueChange={set_appearance}
        />,
      ]}
    />
  );
}
