import { EcosystemLogoMark } from "../../ui/EcosystemLogoMark";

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
        <div className="flex items-center gap-2.5 text-txt-1">
          <EcosystemLogoMark variant="lms" size={32} tone="mono" />
          <div>
            <div className="font-display text-[17px] font-bold tracking-[-0.02em] text-txt-1">Tapiz LMS</div>
            <div className="font-mono text-[10px] font-semibold text-primary-300">{versionLabel}</div>
          </div>
        </div>
      )}
      {collapsed && <EcosystemLogoMark variant="lms" tone="mono" className="text-txt-1" />}
    </div>
  );
}
