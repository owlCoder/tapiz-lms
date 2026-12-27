import { useState } from "react";
import { BaseModal, Button, ColorSwatchPicker, Edit, FormError, Input, Palette, Plus, Trash, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { AcademicCalendarCategory } from "../types";

interface CalendarLegendDialogProps {
  open: boolean;
  categories: AcademicCalendarCategory[];
  saving: boolean;
  error: string | null;
  onClose: () => void;
  /** Resolves when the category is stored, so the form can clear. */
  onSave: (category: { key: string; label: string; color: string; sortOrder: number }, isNew: boolean) => Promise<unknown>;
  onDelete: (key: string) => void;
}

const COLORS = [
  ["#2F6FBA", "blue"], ["#2CA58D", "green"], ["#D64550", "red"], ["#E5A93D", "yellow"],
  ["#168AAD", "turquoise"], ["#6C5CE7", "purple"], ["#F97316", "orange"], ["#EC4899", "pink"],
  ["#C026D3", "magenta"], ["#4F46E5", "indigo"], ["#06B6D4", "cyan"], ["#84CC16", "lime"],
  ["#65A30D", "olive"], ["#A16207", "brown"], ["#64748B", "gray"], ["#1E3A8A", "navy"],
] as const;

function categoryKeyFrom(label: string): string {
  const slug = label
    .toLocaleLowerCase("sr-Latn")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 48);
  return `custom_${slug}`;
}

/** Names and colours of the kinds of dates. */
export function CalendarLegendDialog({ open, categories, saving, error, onClose, onSave, onDelete }: CalendarLegendDialogProps) {
  const { t } = useNamespace("common");
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(COLORS[0][0]);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const reset = () => {
    setName("");
    setEditingKey(null);
  };
  const close = () => {
    reset();
    onClose();
  };
  const save = () => {
    const label = name.trim();
    if (!label || saving) return;
    const key = editingKey ?? categoryKeyFrom(label);
    const sortOrder = categories.find((category) => category.key === key)?.sortOrder ?? 100 + categories.length;
    void onSave({ key, label, color, sortOrder }, !editingKey).then(reset, () => undefined);
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={close}
      title={t("academicCalendar.legendManagement.title")}
      subtitle={t("academicCalendar.legendManagement.description")}
      icon={<Palette size={18} />}
      closeLabel={t("common.cancel")}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" icon={editingKey ? <Palette size={14} /> : <Plus size={14} />} disabled={!name.trim()} loading={saving} onClick={save}>
            {t(editingKey ? "academicCalendar.legendManagement.save" : "academicCalendar.legendManagement.addCategory")}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label className="block text-xs font-semibold text-txt-3">
          {t("academicCalendar.legendManagement.categoryName")}
          <Input className="mt-1.5" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} />
        </label>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-txt-3">{t("academicCalendar.legendManagement.categoryColor")}</p>
          <ColorSwatchPicker
            options={COLORS.map(([value, colorName]) => ({ value, color: value, label: t(`academicCalendar.colors.${colorName}`) }))}
            value={color}
            onChange={setColor}
          />
        </div>
        <ul>
          {categories.map((category) => (
            <li key={category.key} className="flex items-center gap-2 border-t border-(--tapiz-card-border) py-2">
              <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
              <span className="min-w-0 flex-1 truncate text-sm text-txt-2">{category.label}</span>
              <Button
                size="xs"
                variant="secondary"
                icon={<Edit size={13} />}
                aria-label={`${t("academicCalendar.legendManagement.editCategory")}: ${category.label}`}
                onClick={() => {
                  setEditingKey(category.key);
                  setName(category.label);
                  setColor(COLORS.some(([value]) => value === category.color) ? category.color : COLORS[0][0]);
                }}
              />
              {category.isCustom && (
                <Button
                  size="xs"
                  variant="outline-danger"
                  icon={<Trash size={13} />}
                  aria-label={`${t("academicCalendar.legendManagement.deleteCategory")}: ${category.label}`}
                  onClick={() => onDelete(category.key)}
                />
              )}
            </li>
          ))}
        </ul>
        <FormError message={error} />
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}
