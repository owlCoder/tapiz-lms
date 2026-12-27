import { Checkbox } from "@tapizlabs/ui";
import { ClipboardCheck, EmptyState, Input, Layers, Select } from "@tapizlabs/ui";
import { SegmentedTabs } from "../../../../../../shared/components/ui/segmentedTabs";
import type { QuizQuestionSelectionActions, QuizQuestionSelectionData } from "./types";
import { QuizFixedPoolPicker } from "./QuizFixedPoolPicker";

interface QuizQuestionSelectionSectionProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  mode: "create" | "edit" | "duplicate";
  selection: QuizQuestionSelectionData;
  actions: QuizQuestionSelectionActions;
}

export function QuizQuestionSelectionSection({
  t,
  mode,
  selection,
  actions,
}: QuizQuestionSelectionSectionProps) {
  const { banks, form, setForm, selectedBankId, bankTags } = selection;
  const { onSelectBank } = actions;
  return (
    <div>
      <div className="mb-3">
        <SegmentedTabs
          activeId={form.drawMode}
          onChange={(id) => {
            if (id === "fixed") {
              setForm((currentForm) => ({ ...currentForm, drawMode: "fixed" }));
              return;
            }
            setForm((currentForm) => ({
              ...currentForm,
              drawMode: "bank",
              drawBankId: currentForm.drawBankId ?? selectedBankId,
            }));
          }}
          items={[
            { id: "fixed", label: t("quiz.drawModeFixed"), icon: <ClipboardCheck size={14} /> },
            { id: "bank", label: t("quiz.drawModeBank"), icon: <Layers size={14} /> },
          ]}
        />
      </div>

      {form.drawMode === "bank" ? (
        <div className="space-y-3 rounded-xl border border-border p-3">
          <p className="text-xs font-semibold text-txt-3">{t("quiz.drawModeBankHint")}</p>

          {banks.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Layers />} title={t("quiz.noBanks")} />
          ) : (
            // A dropdown, not SegmentedTabs: the number of banks is data, not a fixed set of modes.
            // Segments lay out side by side and wrap once they run out of room, so a subject with
            // ten banks turns this into a multi-row wall of buttons that pushes the rest of the
            // form off screen. A select stays one control at any bank count.
            <div>
              <Select
                value={form.drawBankId != null ? String(form.drawBankId) : ""}
                onChange={(event) => {
                  const bankId = Number(event.target.value);
                  onSelectBank(bankId);
                  setForm((currentForm) => ({ ...currentForm, drawBankId: bankId, drawTagIds: [] }));
                }}
              >
                {form.drawBankId == null ? <option value="">{t("quiz.bankPickerPlaceholder")}</option> : null}
                {banks.map((bank) => (
                  <option key={bank.id} value={bank.id}>
                    {bank.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {bankTags.length > 0 && form.drawBankId != null && (
            <div>
              <p className="mb-1.5 text-2xs font-semibold text-txt-4">{t("quiz.drawModeTagsLabel")}</p>
              <div className="flex flex-wrap gap-2">
                {bankTags.map((tag) => {
                  const checked = form.drawTagIds.includes(tag.id);
                  return (
                    <label
                      key={tag.id}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold text-txt-1 transition-colors ${
                        checked ? "border-(--tapiz-selected) bg-(--tapiz-bg-surface-muted)" : "border-border"
                      }`}
                    >
                      <Checkbox
                        checked={checked}
                        onChange={() =>
                          setForm((currentForm) => ({
                            ...currentForm,
                            drawTagIds: checked
                              ? currentForm.drawTagIds.filter((id) => id !== tag.id)
                              : [...currentForm.drawTagIds, tag.id],
                          }))
                        }
                      />
                      <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
                      {tag.name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <label className="text-xs text-txt-3">{t("quiz.drawCountLabel")}</label>
            <Input
              type="number"
              min={1}
              value={form.drawCount}
              onChange={(event) => setForm((currentForm) => ({ ...currentForm, drawCount: event.target.value }))}
              placeholder={t("quiz.drawCountPlaceholder")}
              className="w-20"
            />
          </div>
        </div>
      ) : (
        <QuizFixedPoolPicker
          t={t}
          mode={mode}
          selection={selection}
          actions={actions}
        />
      )}
    </div>
  );
}
