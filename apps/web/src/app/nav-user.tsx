import { ChevronsUpDownIcon, UsersIcon } from "lucide-react";
import { useNavigate } from "react-router";
import { Path } from "@/app/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import type { User } from "@/login/fake-users";

export type NavUserProps = { user: User; onChangeUser: () => void };

// From the shadcn block "sidebar-07".
export function NavUser({ user, onChangeUser }: NavUserProps) {
  const { isMobile } = useSidebar();
  const navigate = useNavigate();

  function changeUser() {
    // The next user can be unable to see the current page.
    navigate(Path.Actions);
    onChangeUser();
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="size-8 rounded-lg after:rounded-lg">
                <AvatarFallback className="rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
                  {user.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-medium">{user.name}</span>
                <span className="truncate text-xs">{user.organization}</span>
              </span>
              <ChevronsUpDownIcon className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-48" side={isMobile ? "bottom" : "right"} align="end" sideOffset={4}>
            <DropdownMenuItem onSelect={changeUser}>
              <UsersIcon />
              Change user
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
