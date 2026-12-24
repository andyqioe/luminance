/** Finds the components from their folders: `src/components/<group>/<name>/example.tsx`. */

/** The groups, in the order that the gallery and the design system page show them. */
export const GROUPS = ["surfaces", "actions", "choices", "numbers", "text", "navigation", "overlays", "status", "window"] as const;

export type Group = (typeof GROUPS)[number];

export interface CatalogEntry {
  group: Group;
  /** The folder name, for example `segmented_control`. */
  name: string;
  /** The export name, for example `SegmentedControl`. */
  export_name: string;
}

const EXAMPLE_PATTERN = /components\/([a-z]+)\/([a-z_]+)\/example\.tsx$/;

const is_group = (folder: string): folder is Group => GROUPS.some((group) => group === folder);

export const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

export function parse_example(path: string): CatalogEntry {
  const [, group = "", name = ""] = EXAMPLE_PATTERN.exec(path) ?? [];
  if (!is_group(group)) throw new Error(`Not an example in a known group: ${path}`);
  return { group, name, export_name: name.split("_").map(capitalize).join("") };
}

export function sort_entries<Entry extends CatalogEntry>(entries: Entry[]): Entry[] {
  return entries.toSorted((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.name.localeCompare(b.name));
}
