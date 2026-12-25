import {
  Daylight,
  SegmentedControl,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  Switch,
  TitleBar,
  ToolbarTitle,
  type DaylightMood,
} from "luminance";
import { SlidersHorizontal } from "lucide-react";
import { useLayoutEffect, useMemo, useState, type ReactElement } from "react";
import { capitalize } from "../design/catalog";
import { APPEARANCE_ITEMS, useAppearance, useDayTime } from "./appearance";
import { entries, entry_groups, type GalleryEntry } from "./examples";
import { useRefraction } from "./refraction";
import { make_scene } from "./studio/look";
import { Showcase } from "./studio/showcase";
import { Studio } from "./studio/studio";
import { apply_styles } from "./studio/styles";
import { useLook } from "./studio/use_look";

/** The page of this component shows the samples of the studio, because the wall of the gallery is a Daylight. */
const FIRST_NAME = "daylight";

function GroupRows({ members }: { members: GalleryEntry[] }): ReactElement {
  return (
    <SidebarMenu>
      {members.map(({ name, export_name }) => (
        <SidebarMenuItem key={name}>
          <SidebarMenuButton value={name}>{export_name}</SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

function CatalogSidebar({ open_name, on_open }: { open_name: string; on_open: (name: string) => void }): ReactElement {
  return (
    <Sidebar aria-label="Components" value={open_name} onValueChange={on_open}>
      <SidebarContent>
        {entry_groups.map(({ group, members }) => (
          <SidebarGroup key={group}>
            <SidebarGroupLabel>{capitalize(group)}</SidebarGroupLabel>
            <SidebarGroupContent>
              <GroupRows members={members} />
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

function Page({ entry: { name, Example }, mood }: { entry: GalleryEntry; mood: DaylightMood }): ReactElement {
  return (
    <SidebarInset className="stage">
      <SidebarTrigger className="stage_menu" />
      {name === FIRST_NAME ? <Showcase mood={mood} /> : <Example key={name} />}
    </SidebarInset>
  );
}

export function Gallery(): ReactElement {
  const [open_name, set_open_name] = useState(FIRST_NAME);
  const [has_studio, set_studio] = useState(true);
  const [appearance, set_appearance] = useAppearance();
  const [is_refracted, set_refracted] = useRefraction();
  const [look, set_look] = useLook();
  const day_time = useDayTime();
  const open_entry = entries.find(({ name }) => name === open_name);
  if (!open_entry) throw new Error(`No component has the name: ${open_name}`);

  const { mood } = look;
  const { wall, properties } = make_scene(look, { mood, day_time });
  const style_key = JSON.stringify(properties);
  // The glass reads its properties after this, when it renders again.
  useLayoutEffect(() => apply_styles(JSON.parse(style_key) as Record<string, string>), [style_key]);
  // A number of the wall does not change the glass, so the glass renders again only for a new style.
  const sidebar = useMemo(() => <CatalogSidebar open_name={open_name} on_open={set_open_name} />, [open_name, style_key]);
  const page = useMemo(() => <Page entry={open_entry} mood={mood} />, [open_entry, mood, style_key]);

  return (
    <Daylight {...wall} className="window">
      <TitleBar
        aria-label="Gallery"
        items={[
          <ToolbarTitle key="title" title={open_entry.export_name} subtitle={capitalize(open_entry.group)} />,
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
      <SidebarProvider className="window_body">
        {sidebar}
        {page}
        {has_studio && <Studio look={look} view={{ mood, day_time }} set_look={set_look} />}
      </SidebarProvider>
    </Daylight>
  );
}
