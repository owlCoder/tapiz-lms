// components/shared/settings/ThemePreview.tsx
interface ThemePreviewProps {
  theme: "light" | "dark" | "system";
}

export function ThemePreview({ theme }: ThemePreviewProps) {
  const isDark = theme === "dark";
  const bgColor = isDark ? "#0a0f1c" : "#f9fafb";
  const sidebarColor = isDark ? "#0e1117" : "#ffffff";
  const borderColor = isDark ? "#1e2430" : "#e5e7eb";
  const mutedColor = isDark ? "#6a7488" : "#9ca3af";
  const primaryColor = isDark ? "#7cb9f4" : "#0e72e8";

  return (
    <div
      className="rounded-lg overflow-hidden shadow-sm"
      style={{ background: bgColor, border: `1px solid ${borderColor}` }}
    >
      <div className="flex h-[72px]">
        {/* Sidebar mockup */}
        <div
          className="w-8 flex flex-col items-center py-1.5 gap-1.5"
          style={{ background: sidebarColor, borderRight: `1px solid ${borderColor}` }}
        >
          <div className="w-3 h-3 rounded-full" style={{ background: primaryColor }} />
          <div className="w-3 h-3 rounded-md" style={{ background: mutedColor }} />
          <div className="w-3 h-3 rounded-md" style={{ background: mutedColor }} />
        </div>

        {/* Content mockup */}
        <div className="flex-1 p-2 space-y-1.5">
          <div className="flex justify-between items-center">
            <div className="h-1.5 w-8 rounded" style={{ background: mutedColor }} />
            <div className="h-1.5 w-4 rounded" style={{ background: mutedColor }} />
          </div>
          <div className="h-2 w-full rounded" style={{ background: mutedColor, opacity: 0.4 }} />
          <div className="flex gap-1 mt-1">
            <div className="h-3 w-5 rounded-sm" style={{ background: isDark ? "#142d52" : "#daeeff" }} />
            <div className="h-3 w-5 rounded-sm" style={{ background: mutedColor, opacity: 0.3 }} />
            <div className="h-3 w-5 rounded-sm" style={{ background: mutedColor, opacity: 0.3 }} />
          </div>
          <div
            className="h-3 w-full rounded"
            style={{ background: isDark ? "#142d52" : "#daeeff" }}
          />
        </div>
      </div>
    </div>
  );
}