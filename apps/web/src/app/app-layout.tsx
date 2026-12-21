import { Outlet } from "react-router";
import { AppSidebar } from "@/app/app-sidebar";
import type { NavUserProps } from "@/app/nav-user";
import { SiteHeader } from "@/app/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

/** The frame around each page: the menu on the left, the page on the right. */
export function AppLayout(props: NavUserProps) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar {...props} />
        {/* As tall as the window (minus the margin of the frame), so each area scrolls by itself. */}
        <SidebarInset className="h-svh min-w-0 overflow-hidden md:peer-data-[variant=inset]:h-[calc(100svh-1rem)]">
          <SiteHeader />
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 pt-0">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
