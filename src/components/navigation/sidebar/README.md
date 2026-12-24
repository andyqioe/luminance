Shows the main sections of an app in a column at one side of the window.

## Use

- Use a sidebar for the primary navigation of a desktop app.
- Put rows in groups. Give each group a `SidebarGroupLabel`.
- Use `collapsible="icon"` when each row has a clear icon. Then add a `tooltip` to each row.
- The sidebar width is `lg-sidebar-width`. Its glass is `lg-sidebar-glass`.
- Ctrl+B or ⌘B opens and closes the sidebar. Set `shortcut` to change the key.

## Supply

- The parts in this order: `SidebarProvider`, `Sidebar`, `SidebarContent`, `SidebarGroup`, `SidebarGroupContent`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`.
- The page in `SidebarInset`, adjacent to `Sidebar`.
- A `value` on each row. The `Sidebar` keeps the value of the open row.

## Props

| Part and prop | Type | Default |
| --- | --- | --- |
| `SidebarProvider` `open`, `defaultOpen` | `boolean` | open |
| `SidebarProvider` `shortcut` | `string \| false` | `"b"` |
| `SidebarProvider` `breakpoint` | `number` | `768` |
| `Sidebar` `collapsible` | `"offcanvas" \| "icon" \| "none"` | `"offcanvas"` |
| `Sidebar` `side` | `"start" \| "end"` | `"start"` |
| `Sidebar` `value`, `onValueChange` | `string \| null`, `(value: string) => void` | |
| `SidebarMenuButton` `size` | `"sm" \| "default" \| "lg"` | `"default"` |
| `SidebarMenuButton` `render` | `ReactElement` | |
