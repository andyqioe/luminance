import type { ComponentType, ReactElement } from "react";
import { capitalize } from "../../design/catalog";
import { entries, type GalleryEntry } from "../examples";
import { ColorPage, NumberPage, SpacePage, TypePage, type FoundationProps } from "./foundations";
import { Guide } from "./guide";
import { Overview } from "./overview";

/** All pages of the gallery, in the order of the sidebar. */

export interface GalleryPage {
  name: string;
  title: string;
  group: string;
  Content: ComponentType<FoundationProps>;
  /** The group of the studio that has the numbers of this page. */
  control_group?: string;
}

const FOUNDATION_GROUP = "Design system";
const FOUNDATION_PAGES: GalleryPage[] = [
  { name: "overview", title: "Overview", group: FOUNDATION_GROUP, Content: Overview },
  { name: "colours", title: "Colours", group: FOUNDATION_GROUP, Content: ColorPage, control_group: "Colours of text and actions" },
  { name: "type", title: "Type", group: FOUNDATION_GROUP, Content: TypePage, control_group: "Type" },
  { name: "space", title: "Space", group: FOUNDATION_GROUP, Content: SpacePage, control_group: "Space" },
  { name: "numbers", title: "Light and movement", group: FOUNDATION_GROUP, Content: NumberPage },
];

/** The components that have numbers of their own. */
const CONTROL_GROUPS: Record<string, string> = { daylight: "Water", fluid: "Fluid", glass: "Glass", aura: "Aura: listening" };

/** The component, and below it how to use it. */
const make_page = ({ name, export_name, group, Example, guide_text }: GalleryEntry): GalleryPage => ({
  name,
  title: export_name,
  group: capitalize(group),
  control_group: CONTROL_GROUPS[name],
  Content: () => (
    <>
      <div className="page_sample">
        <Example />
      </div>
      <Guide text={guide_text} />
    </>
  ),
});

/** The wall of the gallery is a Daylight, so its page needs no other one. */
const WallSample = (): ReactElement => <p className="wall_line">This wall is the component. Press it, and move the sliders of the studio.</p>;

const find_sample = (entry: GalleryEntry): GalleryEntry => (entry.name === "daylight" ? { ...entry, Example: WallSample } : entry);

export const PAGES: GalleryPage[] = [...FOUNDATION_PAGES, ...entries.map(find_sample).map(make_page)];

const group_names = [...new Set(PAGES.map(({ group }) => group))];

export const PAGE_GROUPS: { group: string; pages: GalleryPage[] }[] = group_names.map((group) => ({
  group,
  pages: PAGES.filter((page) => page.group === group),
}));
