import { EcosystemLogoMark } from "../../ui/EcosystemLogoMark";

interface DesktopSidebarBrandProps {
  collapsed: boolean;
  versionLabel: string;
}

export function DesktopSidebarBrand({ collapsed, versionLabel }: DesktopSidebarBrandProps) {
  return (
    <div
      className={`desktop-sidebar-brand flex h-17 shrink-0 items-center border-b border-border/50 px-3 ${
        collapsed ? "justify-center" : "justify-start"
      }`}
    >
      {!collapsed && (
        <div className="flex min-w-0 items-center gap-3 text-txt-1">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/55 bg-ink-100/55 shadow-sm">
            <EcosystemLogoMark variant="lms" size={28} tone="mono" />
          </span>
          <div className="min-w-0">
            <div className="truncate font-display text-[1.0625rem] font-bold tracking-[-0.02em] text-txt-1">Tapiz LMS</div>
            <div className="mt-0.5 truncate font-mono text-[0.5625rem] font-semibold tracking-wide text-primary-300">{versionLabel}</div>
          </div>
        </div>
      )}
      {collapsed && (
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/55 bg-ink-100/55 shadow-sm">
          <EcosystemLogoMark variant="lms" size={26} tone="mono" className="text-txt-1" />
        </span>
      )}
    </div>
  );
}
