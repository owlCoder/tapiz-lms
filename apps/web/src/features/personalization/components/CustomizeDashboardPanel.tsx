import { useTranslation } from "react-i18next";
import { Button, Checkbox, ChevronDown, ChevronUp, LayoutDashboard, RotateCcw, SidePanel, Switch } from "@tapizlabs/ui";
import type { DashboardCustomization } from "../hooks/useDashboardCustomization";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  customization: DashboardCustomization;
}

function MoveButtons({ label, first, last, onMove }: { label: string; first: boolean; last: boolean; onMove: (direction: -1 | 1) => void }) {
  const { t } = useTranslation("dashboard");
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      <Button variant="ghost" size="xs" iconOnly icon={<ChevronUp size={14} />} title={t("customize.moveUp", { item: label })} disabled={first} onClick={() => onMove(-1)} />
      <Button variant="ghost" size="xs" iconOnly icon={<ChevronDown size={14} />} title={t("customize.moveDown", { item: label })} disabled={last} onClick={() => onMove(1)} />
    </span>
  );
}

/** Section visibility/order and shortcut choice. Changes apply live, so the page is the preview. */
export function CustomizeDashboardPanel({ isOpen, onClose, customization }: Props) {
  const { t } = useTranslation("dashboard");
  const {
    orderedSections, isHidden, setSectionHidden, move,
    shortcutIds, shortcutOptions, maxShortcuts, toggleShortcut, moveShortcut,
    reset, isCustomized,
  } = customization;
  const selected = shortcutIds.map((id) => shortcutOptions.find((option) => option.id === id)!);
  const available = shortcutOptions.filter((option) => !shortcutIds.includes(option.id));
  const atMax = shortcutIds.length >= maxShortcuts;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("customize.title")}
      subtitle={t("customize.subtitle")}
      icon={<LayoutDashboard size={18} />}
      width="md"
      closeLabel={t("customize.done")}
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" icon={<RotateCcw size={14} />} onClick={reset} disabled={!isCustomized}>
            {t("customize.reset")}
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>{t("customize.done")}</Button>
        </div>
      }
    >
      <div className="space-y-7">
        <section>
          <h3 className="text-sm font-semibold text-txt-1">{t("customize.sectionsTitle")}</h3>
          <p className="mt-1 text-xs-plus text-txt-3">{t("customize.sectionsHint")}</p>
          <ul className="mt-3 divide-y divide-border/70 overflow-hidden rounded-xl border border-(--tapiz-card-border)">
            {orderedSections.map((section, index) => {
              const hidden = isHidden(section.id);
              return (
                <li key={section.id} className="flex items-center gap-2 px-2.5 py-2">
                  <MoveButtons label={section.title} first={index === 0} last={index === orderedSections.length - 1} onMove={(d) => move(section.id, d)} />
                  <span className={`min-w-0 flex-1 truncate text-sm font-medium ${hidden ? "text-txt-4" : "text-txt-1"}`}>{section.title}</span>
                  {section.required ? (
                    <span className="shrink-0 text-2xs text-txt-4">{t("customize.required")}</span>
                  ) : (
                    <Switch
                      checked={!hidden}
                      onChange={(visible) => setSectionHidden(section.id, !visible)}
                      label={<span className="sr-only">{t("customize.showSection", { item: section.title })}</span>}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <h3 className="text-sm font-semibold text-txt-1">{t("customize.shortcutsTitle")}</h3>
          <p className="mt-1 text-xs-plus text-txt-3">{t("customize.shortcutsHint", { count: shortcutIds.length, max: maxShortcuts })}</p>
          <ul className="mt-3 divide-y divide-border/70 overflow-hidden rounded-xl border border-(--tapiz-card-border)">
            {[...selected, ...available].map((option) => {
              const checked = shortcutIds.includes(option.id);
              const position = shortcutIds.indexOf(option.id);
              return (
                <li key={option.id} className={`flex items-center gap-2 px-2.5 py-2 ${!checked && atMax ? "opacity-60" : ""}`}>
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <Checkbox checked={checked} disabled={!checked && atMax} onChange={() => toggleShortcut(option.id)} aria-label={option.label} />
                    <span className="tapiz-icon-tile size-8 rounded-lg [&_svg]:size-4">{option.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-txt-1">{option.label}</span>
                      {option.meta ? <span className="block truncate text-xs text-txt-3">{option.meta}</span> : null}
                    </span>
                  </label>
                  {checked ? (
                    <MoveButtons label={option.label} first={position === 0} last={position === shortcutIds.length - 1} onMove={(d) => moveShortcut(option.id, d)} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

        <p className="text-xs text-txt-4">{t("customize.deviceNote")}</p>
      </div>
    </SidePanel>
  );
}
