import { LogoMark } from "@tapizlabs/ui";

interface DesktopSidebarBrandProps {
  collapsed: boolean;
  versionLabel: string;
}

export function DesktopSidebarBrand({ collapsed, versionLabel }: DesktopSidebarBrandProps) {
  return (
    <div
      className={`flex h-14 shrink-0 items-center border-b border-border1 px-3.5 ${
        collapsed ? "justify-center" : "justify-between"
      }`}
    >
      {!collapsed && (
        <div className="flex items-center gap-2.5">
          <LogoMark size={32} className="bg-primary-900 text-white" />
          <div>
            <div className="font-display text-[17px] font-bold tracking-[-0.02em] text-txt-1">Tapiz LMS</div>
            <div className="kicker mt-px">{versionLabel}</div>
          </div>
        </div>
      )}
      {collapsed && <LogoMark />}
    </div>
  );
}
