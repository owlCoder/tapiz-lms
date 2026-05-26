import * as Icon from "../../../../../shared/components/icons";

export function StudentPracticalViewEmptyState() {
  return (
    <div className="border border-dashed border-[var(--color-border-hi)] py-10 text-center">
      <Icon.FileUpload size={24} className="mx-auto mb-2 text-[var(--color-txt-4)]" />
      <p className="text-sm text-[var(--color-txt-3)]">Nema dostupnih aktivnosti.</p>
    </div>
  );
}
