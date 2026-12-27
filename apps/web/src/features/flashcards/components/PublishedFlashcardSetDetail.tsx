import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PublishedFlashcardSet } from "@tapizlabs/sdk/flashcards";
import { Button, ConfirmDialog, EmptyState, Eye, EyeOff, Layers, StatusBadge, Trash } from "@tapizlabs/ui";
import { DetailPane } from "../../../shared/components/ui/DetailPane";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { useDeletePublishedFlashcardSet, usePublishedFlashcards, useSetFlashcardSetPublished } from "../hooks/usePublishedFlashcards";

interface PublishedFlashcardSetDetailProps {
  set: PublishedFlashcardSet;
  onBack: () => void;
}

/**
 * A set with its cards as students will see them. The cards are a snapshot taken when the set was
 * made, so they are changed in the question bank and published again, not here.
 */
export function PublishedFlashcardSetDetail({ set, onBack }: PublishedFlashcardSetDetailProps) {
  const { t } = useTranslation(["flashcards", "knowledge"]);
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const { data: cards = [], isLoading } = usePublishedFlashcards(set.id);
  const { mutate: setPublished, isPending: updating } = useSetFlashcardSetPublished();
  const { mutate: deleteSet } = useDeletePublishedFlashcardSet();
  const [confirm, setConfirm] = useState<"delete" | "retract" | null>(null);
  const published = set.publishedAt !== null;

  // Releasing and retracting are the one thing that changes who can read the cards.
  const changeVisibility = (next: boolean) => setPublished(
    { setId: set.id, published: next },
    {
      onSuccess: () => showToast(next ? t("published.releaseSuccess") : t("published.retractSuccess"), true),
      onError: (e) => showToast(resolveApiError(e, t("published.updateError")), false),
    },
  );

  const remove = () => deleteSet(set.id, {
    onSuccess: () => {
      showToast(t("published.deleteSuccess"), true);
      onBack();
    },
    onError: (e) => showToast(resolveApiError(e, t("published.deleteError")), false),
  });

  return (
    <DetailPane
      title={set.name}
      back={{ label: t("knowledge:banks.backToList"), onBack }}
      meta={(
        <>
          <StatusBadge variant={published ? "success" : "default"} label={published ? t("published.visibleBadge") : t("published.draftBadge")} />
          <span>{t("list.cardCount", { count: set.cardCount })}</span>
        </>
      )}
      actions={(
        <>
          {published ? (
            <Button variant="secondary" size="sm" loading={updating} icon={<EyeOff size={15} />} onClick={() => setConfirm("retract")}>{t("published.retract")}</Button>
          ) : (
            <Button size="sm" loading={updating} icon={<Eye size={15} />} onClick={() => changeVisibility(true)}>{t("published.release")}</Button>
          )}
          <Button variant="ghost" size="sm" icon={<Trash size={15} />} onClick={() => setConfirm("delete")}>{t("published.delete")}</Button>
        </>
      )}
    >
      {isLoading ? (
        <PageLoadingState />
      ) : cards.length === 0 ? (
        <EmptyState size="compact" surface={false} icon={<Layers />} title={t("published.noCards")} />
      ) : (
        <ol className="grid gap-2 xl:grid-cols-2">
          {cards.map((card, index) => (
            <li key={card.id} className="rounded-xl border border-border p-3">
              <p className="text-xs text-txt-4">{t("published.cardIndex", { index: index + 1, total: cards.length })}</p>
              <p className="mt-1 text-sm font-semibold text-txt-1">{card.question}</p>
              <p className="mt-1 text-sm text-txt-3">{card.answer}</p>
            </li>
          ))}
        </ol>
      )}

      {confirm === "delete" && (
        <ConfirmDialog
          title={t("published.deleteTitle", { name: set.name })}
          description={t("published.deleteDescription")}
          confirmLabel={t("published.deleteConfirm")}
          danger
          icon={<Trash size={20} className="text-warn" />}
          onConfirm={() => { remove(); setConfirm(null); }}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === "retract" && (
        <ConfirmDialog
          title={t("published.retractTitle", { name: set.name })}
          description={t("published.retractDescription")}
          confirmLabel={t("published.retractConfirm")}
          icon={<EyeOff size={20} />}
          onConfirm={() => { changeVisibility(false); setConfirm(null); }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </DetailPane>
  );
}
