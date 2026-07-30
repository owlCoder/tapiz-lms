import { Button } from "@tapizlabs/ui";
import { Checkbox } from "@tapizlabs/ui";
import { Input, SegmentedTabs, Select, Surface } from "@tapizlabs/ui";
import { Check, ClipboardCheck, Layers, RefreshCw, X } from "@tapizlabs/ui";
import type { QuestionBankSummaryDto, QuestionTagDto } from "../../../models/QuestionBank";
import type { QuizFormState } from "./types";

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
            <p className="rounded-lg border border-dashed border-border-hi py-3 text-center text-xs text-txt-4">
              {t("quiz.noBanks")}
            </p>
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

function QuizFixedPoolPicker({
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
      <label className="mb-2 block text-xs font-semibold text-txt-3">
        {t("quiz.bankQuestions")}{" "}
        {mode === "edit" && (
          <span className="normal-case font-normal text-txt-4">
            {t("quiz.editedSelected", { count: form.selectedQuestionIds.length })}
          </span>
        )}
      </label>

      {/* Same reasoning as the bank-mode picker: bank count is data, so it gets a select. */}
      {banks.length > 1 && (
        <div className="mb-3">
          <Select
            value={selectedBankId != null ? String(selectedBankId) : ""}
            onChange={(event) => onSelectBank(Number(event.target.value))}
          >
            {selectedBankId == null ? <option value="">{t("quiz.bankPickerPlaceholder")}</option> : null}
            {banks.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      {banks.length === 0 && (
        <p className="rounded-lg border border-dashed border-border-hi py-3 text-center text-xs text-txt-4">
          {t("quiz.noBanks")}
        </p>
      )}

      {banks.length > 0 && allQuestionsInBank.length === 0 && (
        <div className="rounded-xl border border-dashed border-border-hi bg-ink-300/20 px-4 py-6 text-center">
          <p className="text-xs font-semibold text-txt-3">{t("quiz.bankQuestions")}</p>
          <p className="mt-2 text-sm text-txt-4">{t("banks.noQuestionsEmpty")}</p>
        </div>
      )}

      {allQuestionsInBank.length > 0 && (
        <>
          <Surface radius="lg" padding="sm" className="mb-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-2xs font-semibold text-txt-4">
                  {t("quiz.bankQuestions")}
                </p>
                <p className="text-xs text-txt-3">
                  {t("quiz.selectedCount", {
                    selected: form.selectedQuestionIds.length,
                    total: allQuestionsInBank.length,
                  })}
                </p>
              </div>

              {form.selectedQuestionIds.length > 1 && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-txt-3">{t("quiz.drawCountLabel")}</label>
                  <Input
                    type="number"
                    min={1}
                    max={form.selectedQuestionIds.length}
                    value={form.drawCount}
                    onChange={(event) =>
                      setForm((currentForm) => ({ ...currentForm, drawCount: event.target.value }))
                    }
                    placeholder={t("quiz.drawCountPlaceholder")}
                    className="w-20"
                  />
                  <span className="text-xs text-txt-4">
                    {t("quiz.drawCountHint", { total: form.selectedQuestionIds.length })}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-2xs font-semibold text-txt-4">
                  {t("quiz.randomDrawInputLabel")}
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={allQuestionsInBank.length}
                    value={form.randomCount}
                    onChange={(event) =>
                      setForm((currentForm) => ({ ...currentForm, randomCount: event.target.value }))
                    }
                    placeholder="N"
                    className="w-1/2 shrink-0"
                  />
                  <Button
                    size="xs"
                    variant="secondary"
                    fullWidth
                    icon={<RefreshCw size={11} />}
                    onClick={onSelectRandom}
                    className="w-1/2 justify-start"
                  >
                    {t("quiz.randomDraw")}
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-2xs font-semibold text-txt-4">
                  {t("quiz.actions")}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="xs"
                    variant="secondary"
                    fullWidth
                    icon={<Check size={11} />}
                    onClick={onSelectAllQuestions}
                    className="w-1/2 justify-start"
                  >
                    {t("quiz.selectAll")}
                  </Button>
                  <Button
                    size="xs"
                    variant="secondary"
                    fullWidth
                    icon={<X size={11} />}
                    onClick={onClearSelectedQuestions}
                    className="w-1/2 justify-start"
                  >
                    {t("quiz.clearAll")}
                  </Button>
                </div>
              </div>
            </div>

            {bankTags.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className="text-2xs font-semibold text-txt-4">
                  {t("quiz.selectionMode")}
                </p>
                <SegmentedTabs
                  activeId={showTagDistribution ? "byTags" : "standard"}
                  onChange={(id) => setShowTagDistribution(id === "byTags")}
                  items={[
                    { id: "standard", label: t("quiz.standardMode") },
                    { id: "byTags", label: t("quiz.byTags") },
                  ]}
                />
              </div>
            )}
          </Surface>

          {showTagDistribution && bankTags.length > 0 && (
            <Surface radius="lg" padding="sm" className="mb-2">
              <p className="mb-3 text-xs font-semibold text-txt-3">{t("quiz.tagDistribTitle")}</p>
              {bankTags.map((tag) => (
                <div key={tag.id} className="mb-2 grid grid-cols-[minmax(0,1fr)_72px] items-center gap-3">
                  <span className="text-sm font-semibold" style={{ color: tag.color }}>
                    {tag.name}
                  </span>
                  <Input
                    type="number"
                    min={0}
                    value={tagDistribution[tag.id] ?? ""}
                    onChange={(event) =>
                      setTagDistribution((currentDistribution) => ({
                        ...currentDistribution,
                        [tag.id]: event.target.value,
                      }))
                    }
                    placeholder="0"
                  />
                </div>
              ))}
              <div className="mt-3">
                <Button
                  size="xs"
                  variant="ghost"
                  icon={<RefreshCw size={11} />}
                  onClick={() => void onDrawByTagDistribution()}
                >
                  {t("quiz.tagDistribApply")}
                </Button>
              </div>
            </Surface>
          )}

          <div className="max-h-48 space-y-1 overflow-y-auto">
            {allQuestionsInBank.map((question) => {
              const selected = form.selectedQuestionIds.includes(question.id);
              return (
                <label
                  key={question.id}
                  className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 transition-colors ${
                    selected
                      ? "border-primary-300 bg-primary-300/10"
                      : "border-border bg-ink-300"
                  }`}
                >
                  <Checkbox checked={selected} onChange={() => onToggleQuestion(question.id)} />
                  <span className="text-xs text-txt-2">
                    {question.text.length > 80 ? `${question.text.slice(0, 80)}...` : question.text}
                    <span className="ml-1 text-txt-4">({question.points} bod.)</span>
                  </span>
                </label>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
