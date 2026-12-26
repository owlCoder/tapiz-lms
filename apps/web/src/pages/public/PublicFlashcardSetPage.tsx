import { useState } from "react";
import { useParams } from "react-router-dom";
import { BookOpen, Button, Eye, Layers, RotateCcw, WarningTriangle, X } from "@tapizlabs/ui";
import { PublicNotice } from "../../shared/components/ui/PublicNotice";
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
  const steps = PUBLIC_STEP_ICONS.map((StepIcon, index) => ({ icon: <StepIcon size={16} />, text: t(`public.step${index + 1}`) }));

  return (
    <PublicPageShell>
      <main className="mx-auto max-w-4xl px-4 pb-6">
        {isLoading && <PageLoadingState />}

        {isError && (
          <PublicNotice
            icon={<WarningTriangle size={26} />}
            tone="error"
            title={t("public.notFoundTitle")}
            message={t("public.notFoundMsg")}
            stepsTitle={t("public.stepsTitle")}
            steps={steps}
          />
        )}

        {set && !studying && (
          <PublicNotice
            icon={<Layers size={26} />}
            tone="success"
            title={set.name}
            message={`${set.subjectName} · ${t("public.cardCount", { count: set.cards.length })}`}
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
            stepsTitle={t("public.stepsTitle")}
            steps={steps}
          />
        )}

        {set && studying && (
          <div className="tapiz-card mt-8 p-6">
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
