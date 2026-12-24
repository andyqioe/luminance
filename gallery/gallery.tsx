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
} from "luminance";
import { useState, type ReactElement } from "react";
import { capitalize } from "../design/catalog";
import { APPEARANCE_ITEMS, useAppearance } from "./appearance";
import { entries, entry_groups, type GalleryEntry } from "./examples";
import { useRefraction } from "./refraction";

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

export function Gallery(): ReactElement {
  const [open_name, set_open_name] = useState("daylight");
  const [appearance, set_appearance] = useAppearance();
  const [is_refracted, set_refracted] = useRefraction();
  const open_entry = entries.find(({ name }) => name === open_name);
  if (!open_entry) throw new Error(`No component has the name: ${open_name}`);

  const { Example, export_name, group } = open_entry;
  return (
    <Daylight className="window">
      <TitleBar
        aria-label="Gallery"
        items={[
          <ToolbarTitle key="title" title={export_name} subtitle={capitalize(group)} />,
          "spacer",
          <label key="refraction" className="row title_refraction">
            Refraction
            <Switch checked={is_refracted} onCheckedChange={set_refracted} />
          </label>,
          <SegmentedControl
            key="appearance"
            aria-label="Appearance"
            items={APPEARANCE_ITEMS}
            value={appearance}
            onValueChange={set_appearance}
          />,
        ]}
      />
      <SidebarProvider className="window_body">
        <CatalogSidebar open_name={open_name} on_open={set_open_name} />
        <SidebarInset className="stage">
          <SidebarTrigger className="stage_menu" />
          <Example key={open_name} />
        </SidebarInset>
      </SidebarProvider>
    </Daylight>
  );
}
