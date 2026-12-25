import {
  Daylight,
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
} from "luminance";
import { useLayoutEffect, useMemo, useState, type ReactElement } from "react";
import { useAppearance, useTheme } from "./appearance";
import { PAGE_GROUPS, PAGES, type GalleryPage } from "./pages/pages";
import { useRefraction } from "./refraction";
import { list_properties } from "./studio/design";
import { Studio } from "./studio/studio";
import { apply_design } from "./studio/styles";
import { useDesign } from "./studio/use_design";
import { GalleryTitle } from "./title";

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

export function Gallery(): ReactElement {
  const [open_name, set_open_name] = useState(FIRST_NAME);
  const [is_scrolled, set_scrolled] = useState(false);
  const [has_studio, set_studio] = useState(true);
  const [appearance, set_appearance] = useAppearance();
  const [is_refracted, set_refracted] = useRefraction();
  const [design, set_design] = useDesign();
  const theme = useTheme();
  const { title, group, control_group, Content } = find_page(open_name);

  // The glass reads its tokens when it renders. So it renders again in the same step as the page gets them.
  const properties = useMemo(() => list_properties(design, theme), [design, theme]);
  useLayoutEffect(() => apply_design(design.look, properties), [design.look, properties]);

  const open_page = (name: string): void => {
    set_open_name(name);
    set_scrolled(false);
  };
  return (
    <Daylight>
      <SidebarProvider className="window">
        <GalleryTitle {...{ title, group, is_scrolled, has_studio, set_studio, is_refracted, set_refracted, appearance, set_appearance }} />
        <PageSidebar open_name={open_name} on_open={open_page} />
        <SidebarInset key={open_name} className="stage" onScroll={({ currentTarget }) => set_scrolled(currentTarget.scrollTop > 0)}>
          <Content design={design} theme={theme} />
        </SidebarInset>
        {has_studio && <Studio design={design} theme={theme} set_design={set_design} page_group={control_group} />}
      </SidebarProvider>
    </Daylight>
  );
}
