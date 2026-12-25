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
import { SlidersHorizontal } from "lucide-react";
import { useLayoutEffect, useMemo, useState, type ReactElement } from "react";
import { APPEARANCE_ITEMS, useAppearance, useTheme } from "./appearance";
import type { FoundationProps } from "./pages/foundations";
import { PAGE_GROUPS, PAGES, type GalleryPage } from "./pages/pages";
import { useRefraction } from "./refraction";
import { list_properties } from "./studio/design";
import { Studio } from "./studio/studio";
import { apply_design } from "./studio/styles";
import { useDesign } from "./studio/use_design";

const FIRST_NAME = "overview";

const find_page = (name: string): GalleryPage => {
  const page = PAGES.find((other) => other.name === name);
  if (!page) throw new Error(`No page has the name: ${name}`);
  return page;
};

function PageRows({ pages }: { pages: GalleryPage[] }): ReactElement {
  return (
    <SidebarMenu>
      {pages.map(({ name, title }) => (
        <SidebarMenuItem key={name}>
          <SidebarMenuButton value={name}>{title}</SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

function PageSidebar({ open_name, on_open }: { open_name: string; on_open: (name: string) => void }): ReactElement {
  return (
    <Sidebar aria-label="Pages" value={open_name} onValueChange={on_open}>
      <SidebarContent>
        {PAGE_GROUPS.map(({ group, pages }) => (
          <SidebarGroup key={group}>
            <SidebarGroupLabel>{group}</SidebarGroupLabel>
            <SidebarGroupContent>
              <PageRows pages={pages} />
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

function Page({ page: { name, Content }, ...content_props }: FoundationProps & { page: GalleryPage }): ReactElement {
  return (
    <SidebarInset key={name} className="stage">
      <SidebarTrigger className="stage_menu" />
      <Content {...content_props} />
    </SidebarInset>
  );
}

export function Gallery(): ReactElement {
  const [open_name, set_open_name] = useState(FIRST_NAME);
  const [has_studio, set_studio] = useState(true);
  const [appearance, set_appearance] = useAppearance();
  const [is_refracted, set_refracted] = useRefraction();
  const [design, set_design] = useDesign();
  const theme = useTheme();
  const page = find_page(open_name);

  // The glass reads its tokens when it renders. So it renders again in the same step as the page gets them.
  const properties = useMemo(() => list_properties(design, theme), [design, theme]);
  useLayoutEffect(() => apply_design(design.look, properties), [design.look, properties]);

  return (
    <Daylight className="window">
      <TitleBar
        aria-label="Gallery"
        items={[
          <ToolbarTitle key="title" title={page.title} subtitle={page.group} />,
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
        <PageSidebar open_name={open_name} on_open={set_open_name} />
        <Page page={page} design={design} theme={theme} />
        {has_studio && <Studio design={design} theme={theme} set_design={set_design} page_group={page.control_group} />}
      </SidebarProvider>
    </Daylight>
  );
}
