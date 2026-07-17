import { Popover, Eye } from "@tapizlabs/ui";
import { AccessibilityControls } from "../../../../shared/components/shared/AccessibilityControls";

export function NavAccessibilityToggle({ label }: { label: string }) {
  return (
    <Popover
      align="end"
      trigger={
        <button type="button" aria-label={label} className="lp-icon-button">
          <Eye size={16} />
        </button>
      }
    >
      <div className="w-72 p-1">
        <AccessibilityControls />
      </div>
    </Popover>
  );
}
