import { useState } from "react";
import { useParams } from "react-router-dom";
import { BookOpen, Button, Eye, Layers, RotateCcw, WarningTriangle, X } from "@tapizlabs/ui";
import { ThemedSplitEmptyState } from "@/shared/components/ui/ThemedSplitEmptyState";
import { PublicPageShell } from "../../shared/components/ui/PublicPageShell";
import { useNamespace } from "../../i18n/useNamespace";
import { usePublicFlashcardSet } from "../../features/flashcards/hooks/useFlashcards";
import { useStudySession } from "../../features/flashcards/hooks/useStudySession";
import { FlashcardFlipCard } from "../../features/flashcards/components/FlashcardFlipCard";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

const PUBLIC_STEP_ICONS = [Eye, RotateCcw, BookOpen] as const;

export default function PublicFlashcardSetPage() {
  const { t } = useNamespace("flashcards");
  const { token } = useParams<{ token: string }>();
  const { data: set, isLoading, isError } = usePublicFlashcardSet(token ?? null);
  const [studying, setStudying] = useState(false);
  const session = useStudySession(set?.cards ?? []);

  return (
    <PublicPageShell>
      <main className="mx-auto max-w-4xl px-6 py-10">
        {isLoading && <PageLoadingState />}

        {isError && (
          <ThemedSplitEmptyState
            icon={<WarningTriangle size={24} />}
            glyph="knowledge"
            title={t("public.notFoundTitle")}
            description={t("public.notFoundMsg")}
            aside={(
              <div>
                <h3 className="font-display text-sm font-semibold text-txt-1">{t("public.stepsTitle")}</h3>
                <div className="mt-4 grid gap-3">
                  {PUBLIC_STEP_ICONS.map((StepIcon, index) => (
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
        )}

        {set && !studying && (
          <ThemedSplitEmptyState
            icon={<Layers size={24} />}
            glyph="knowledge"
            title={set.name}
            description={`${set.subjectName} · ${t("public.cardCount", { count: set.cards.length })}`}
            action={(
              <Button
                type="button"
                variant="primary"
                icon={<BookOpen size={15} />}
                disabled={set.cards.length === 0}
                onClick={() => setStudying(true)}
              >
                {t("public.study")}
              </Button>
            )}
            aside={(
              <div>
                <h3 className="font-display text-sm font-semibold text-txt-1">{t("public.stepsTitle")}</h3>
                <div className="mt-4 grid gap-3">
                  {PUBLIC_STEP_ICONS.map((StepIcon, index) => (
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
        )}

        {set && studying && (
          <div className="rounded-2xl border border-border/60 bg-ink-200/80 p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-txt-1">{set.name}</h2>
                <p className="text-xs text-txt-3">{t("study.progress", { current: session.index + 1, total: set.cards.length })}</p>
              </div>
              <Button variant="secondary" size="sm" icon={<X size={14} />} onClick={() => setStudying(false)}>
                {t("detail.close")}
              </Button>
            </div>
            <FlashcardFlipCard
              card={session.card}
              flipped={session.flipped}
              onFlip={session.flip}
              onPrevious={session.goPrevious}
              onNext={session.goNext}
            />
          </div>
        )}
      </main>
    </PublicPageShell>
  );
}
