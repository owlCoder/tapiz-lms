// Mini UI preview rendered inside theme-selection buttons in Appearance settings.
// Miniature UI preview rendered inside theme-selection buttons in Appearance settings.
interface ThemePreviewProps {
  theme: "light" | "dark";
}

export function ThemePreview({ theme }: ThemePreviewProps) {
  if (theme === "light") {
    return (
      <div
        style={{ background: "#f9fafb", border: "1px solid #e5e7eb" }}
        className="rounded-lg p-2 h-15.5 flex flex-col gap-1.5 overflow-hidden"
      >
        <div className="flex gap-1.5 items-center">
          <div className="bg-primary-600 w-3 h-3 rounded-sm shrink-0" />
          <div style={{ background: "#e5e7eb" }} className="h-1.5 w-10 rounded" />
        </div>
        <div style={{ background: "#e5e7eb" }} className="h-2 w-18 rounded" />
        <div
          style={{ background: "#f3f4f6", border: "1px solid #e5e7eb" }}
          className="h-4 rounded mt-auto w-full"
        />
      </div>
    );
  }

  return (
    <div className="rounded-lg p-2 h-15.5 flex flex-col gap-1.5 overflow-hidden bg-gray-900 border border-gray-700">
      <div className="flex gap-1.5 items-center">
        <div className="w-3 h-3 rounded-sm shrink-0 bg-primary-500" />
        <div className="h-1.5 w-10 rounded bg-gray-700" />
      </div>
      <div className="h-2 w-18 rounded bg-gray-700" />
      <div className="h-4 rounded mt-auto w-full bg-gray-800 border border-gray-700" />
    </div>
  );
}