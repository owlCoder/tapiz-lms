import { Checkbox } from "@tapizlabs/ui";
import { Input, SegmentedTabs, Select, Surface } from "@tapizlabs/ui";
import { ClipboardCheck, Layers } from "@tapizlabs/ui";
import type { QuestionBankSummaryDto, QuestionTagDto } from "../../../models/QuestionBank";
import type { QuizFormState } from "./types";
import { TableEmptyState } from "../../../../../shared/components/shared/TableEmptyState";
import { QuizFixedPoolPicker } from "./QuizFixedPoolPicker";

interface QuizQuestionSelectionSectionProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  mode: "create" | "edit" | "duplicate";
  banks: QuestionBankSummaryDto[];
  form: QuizFormState;
  setForm: React.Dispatch<React.SetStateAction<QuizFormState>>;
  selectedBankId: number | null;
  onSelectBank: (bankId: number) => void;
  bankTags: QuestionTagDto[];
  allQuestionsInBank: Array<{ id: number; text: string; points: number }>;
  showTagDistribution: boolean;
  setShowTagDistribution: React.Dispatch<React.SetStateAction<boolean>>;
  tagDistribution: Record<number, string>;
  setTagDistribution: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  onToggleQuestion: (questionId: number) => void;
  onSelectRandom: () => void;
  onSelectAllQuestions: () => void;
  onClearSelectedQuestions: () => void;
  onDrawByTagDistribution: () => void;
}

export function QuizQuestionSelectionSection({
  t,
  mode,
  banks,
  form,
  setForm,
  selectedBankId,
  onSelectBank,
  bankTags,
  allQuestionsInBank,
  showTagDistribution,
  setShowTagDistribution,
  tagDistribution,
  setTagDistribution,
  onToggleQuestion,
  onSelectRandom,
  onSelectAllQuestions,
  onClearSelectedQuestions,
  onDrawByTagDistribution,
}: QuizQuestionSelectionSectionProps) {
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
        <Surface radius="lg" padding="sm">
          <label className="mb-2 block text-xs font-semibold text-txt-3">{t("quiz.drawModeBankHint")}</label>

          {banks.length === 0 ? (
            <TableEmptyState size="compact" glyph="knowledge" message={t("quiz.noBanks")} />
          ) : (
            // A dropdown, not SegmentedTabs: the number of banks is data, not a fixed set of modes.
            // Segments lay out side by side and wrap once they run out of room, so a subject with
            // ten banks turns this into a multi-row wall of buttons that pushes the rest of the
            // form off screen. A select stays one control at any bank count.
            <div className="mb-3">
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
            <div className="mb-3">
              <p className="mb-1.5 text-2xs font-semibold text-txt-4">{t("quiz.drawModeTagsLabel")}</p>
              <div className="flex flex-wrap gap-2">
                {bankTags.map((tag) => {
                  const checked = form.drawTagIds.includes(tag.id);
                  return (
                    <label
                      key={tag.id}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors ${
                        checked ? "border-primary-300 bg-primary-300/10" : "border-border bg-ink-300"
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
                      <span style={{ color: tag.color }}>{tag.name}</span>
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
        </Surface>
      ) : (
        <QuizFixedPoolPicker
          t={t}
          mode={mode}
          banks={banks}
          form={form}
          setForm={setForm}
          selectedBankId={selectedBankId}
          onSelectBank={onSelectBank}
          bankTags={bankTags}
          allQuestionsInBank={allQuestionsInBank}
          showTagDistribution={showTagDistribution}
          setShowTagDistribution={setShowTagDistribution}
          tagDistribution={tagDistribution}
          setTagDistribution={setTagDistribution}
          onToggleQuestion={onToggleQuestion}
          onSelectRandom={onSelectRandom}
          onSelectAllQuestions={onSelectAllQuestions}
          onClearSelectedQuestions={onClearSelectedQuestions}
          onDrawByTagDistribution={onDrawByTagDistribution}
        />
      )}
    </div>
  );
}
