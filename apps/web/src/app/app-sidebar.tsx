import { MessagesSquareIcon } from "lucide-react";
import { Link } from "react-router";
import { NavUser, type NavUserProps } from "@/app/nav-user";
import { Path, pages, useCurrentPage } from "@/app/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

// From the shadcn block "sidebar-07": the menu shrinks to icons.
// "inset" puts the page in a rounded frame, also when the menu is small.
export function AppSidebar(props: NavUserProps) {
  const { setOpenMobile } = useSidebar();
  const current = useCurrentPage();
  const close = () => setOpenMobile(false);

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to={Path.Actions} onClick={close}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <MessagesSquareIcon className="size-4" />
                </span>
                <span className="truncate text-sm font-medium">Meeting follow-up</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Follow-up</SidebarGroupLabel>
          <SidebarMenu>
            {pages.map(({ title, path, icon: Icon }) => (
              <SidebarMenuItem key={path}>
                <SidebarMenuButton
                  asChild
                  isActive={path === current?.path}
                  tooltip={title}
                  className="data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground"
                >
                  <Link to={path} onClick={close} aria-current={path === current?.path ? "page" : undefined}>
                    <Icon />
                    <span className="truncate">{title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavUser {...props} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
