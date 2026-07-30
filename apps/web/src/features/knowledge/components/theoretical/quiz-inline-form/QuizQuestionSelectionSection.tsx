import { Button } from "@tapizlabs/ui";
import { Checkbox } from "@tapizlabs/ui";
import { Input, SegmentedTabs, Select, Surface, Switch } from "@tapizlabs/ui";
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
            {/*
              The count leads, because it is the one thing an assistant checks before saving. It was
              previously a quiet second line under a section label, reading as "250 / 251" with no
              indication which number was which.
            */}
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-sm font-semibold text-txt-1">
                {t("quiz.selectedCount", {
                  selected: form.selectedQuestionIds.length,
                  total: allQuestionsInBank.length,
                })}
              </p>
              {/* Select all / clear sit beside the count they change, not under an "Actions"
                  heading. Two buttons are not a section. */}
              <div className="flex items-center gap-1">
                <Button size="xs" variant="ghost" icon={<Check size={11} />} onClick={onSelectAllQuestions}>
                  {t("quiz.selectAll")}
                </Button>
                <Button size="xs" variant="ghost" icon={<X size={11} />} onClick={onClearSelectedQuestions}>
                  {t("quiz.clearAll")}
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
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
                    className="w-24 shrink-0"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<RefreshCw size={12} />}
                    onClick={onSelectRandom}
                  >
                    {t("quiz.randomDraw")}
                  </Button>
                </div>
              </div>

              {/* Only meaningful once more than one question is selected: it narrows the selected
                  pool to a per-student subset. */}
              {form.selectedQuestionIds.length > 1 && (
                <div className="space-y-1.5">
                  <label className="block text-2xs font-semibold text-txt-4">
                    {t("quiz.drawCountLabel")}
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      max={form.selectedQuestionIds.length}
                      value={form.drawCount}
                      onChange={(event) =>
                        setForm((currentForm) => ({ ...currentForm, drawCount: event.target.value }))
                      }
                      placeholder={t("quiz.drawCountPlaceholder")}
                      className="w-24 shrink-0"
                    />
                    <span className="text-xs text-txt-4">
                      {t("quiz.drawCountHint", { total: form.selectedQuestionIds.length })}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* A switch: the two modes are on/off for one behaviour, and the off state is simply
                picking questions by hand. Naming the mode being turned on says more than two
                labels the assistant has to compare. */}
            {bankTags.length > 0 && (
              <div className="mt-3 border-t border-border/50 pt-3">
                <Switch
                  label={t("quiz.byTags")}
                  description={t("quiz.byTagsHint")}
                  checked={showTagDistribution}
                  onChange={setShowTagDistribution}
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

          {/* Taller than the old 48: a 250-question bank through a ~4-row window is a lot of
              scrolling to confirm a selection. */}
          <div className="max-h-80 space-y-1 overflow-y-auto pr-1">
            {allQuestionsInBank.map((question) => {
              const selected = form.selectedQuestionIds.includes(question.id);
              return (
                <label
                  key={question.id}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
                    selected
                      ? "border-primary-300/50 bg-primary-300/8"
                      : "border-transparent bg-ink-300/60 hover:bg-ink-100/70"
                  }`}
                >
                  <Checkbox checked={selected} onChange={() => onToggleQuestion(question.id)} />
                  <span className="min-w-0 flex-1 text-xs leading-relaxed text-txt-2">
                    {/* Wraps to two lines instead of being sliced at 80 characters, which cut two
                        similarly-worded questions down to the same visible text. */}
                    <span className="line-clamp-2">{question.text}</span>
                    <span className="mt-0.5 block text-2xs text-txt-4">
                      {t("quiz.questionPoints", { count: question.points })}
                    </span>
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
