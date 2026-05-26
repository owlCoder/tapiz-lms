import * as Icon from "../../../../shared/components/icons";

export function StudentMaterialsEmptyState() {
  return (
    <div className="border border-dashed border-[var(--color-border-hi)] py-8 text-center">
      <Icon.Layers size={26} className="mx-auto mb-2 text-[var(--color-txt-4)]" />
      <p className="text-sm text-[var(--color-txt-3)]">Nema materijala za ovaj predmet.</p>
    </div>
  );
}
