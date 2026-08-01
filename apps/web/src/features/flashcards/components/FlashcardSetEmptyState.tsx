import { useTranslation } from "react-i18next";
import { BookOpen, Button, Eye, Layers, Plus, RotateCcw } from "@tapizlabs/ui";
import { ThemedSplitEmptyState } from "@/shared/components/ui/ThemedSplitEmptyState";

const STEP_ICONS = [Eye, RotateCcw, BookOpen] as const;

interface FlashcardSetEmptyStateProps {
  onCreate: () => void;
}

/**
 * Whole-page empty state for `/flashcards`, so it uses the mandated large composition (icon tile,
 * title, explanation, primary action, side rail) rather than the compact `EmptyState` variant,
 * which is reserved for dense tables and panels.
 */
export function FlashcardSetEmptyState({ onCreate }: FlashcardSetEmptyStateProps) {
  const { t } = useTranslation("flashcards");

  return (
    <ThemedSplitEmptyState
      icon={<Layers size={24} />}
      glyph="knowledge"
      title={t("list.emptyTitle")}
      description={t("list.emptyDescription")}
      action={(
        <Button type="button" variant="primary" icon={<Plus size={14} />} onClick={onCreate}>
          {t("list.emptyAction")}
        </Button>
      )}
      aside={(
        <div>
          <h3 className="font-display text-sm font-semibold text-txt-1">{t("public.stepsTitle")}</h3>
          <div className="mt-4 grid gap-3">
            {STEP_ICONS.map((StepIcon, index) => (
              <div key={index} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-200/55 px-3 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-300/8 text-primary-300">
                  <StepIcon size={15} />
                </span>
                <p className="text-xs leading-relaxed text-txt-3">{t(`public.step${index + 1}`)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    />
  );
}
