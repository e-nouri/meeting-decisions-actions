import { useCurrentPage } from "@/app/navigation";
import { ThemeSwitch } from "@/app/theme-switch";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function SiteHeader() {
  const page = useCurrentPage();

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <SidebarTrigger className="-ml-1" />
      <Separator
        orientation="vertical"
        className="mr-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
      />
      <h1 className="text-sm font-medium">{page?.title}</h1>
      <div className="ml-auto">
        <ThemeSwitch />
      </div>
    </header>
  );
}
