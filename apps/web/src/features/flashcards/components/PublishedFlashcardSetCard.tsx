import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Button, ConfirmDialog, Eye, EyeOff, Layers, Trash } from "@tapizlabs/ui";
import type { PublishedFlashcardSet } from "@tapizlabs/sdk/flashcards";

interface PublishedFlashcardSetCardProps {
  set: PublishedFlashcardSet;
  isUpdating: boolean;
  onOpen: () => void;
  onTogglePublished: (published: boolean) => void;
  onDelete: () => void;
}

/**
 * The owning assistant's view of a published set. Shows whether students can currently see it
 * and lets the assistant release or retract it, which is the one action that changes who can
 * read the cards.
 */
export function PublishedFlashcardSetCard({
  set,
  isUpdating,
  onOpen,
  onTogglePublished,
  onDelete,
}: PublishedFlashcardSetCardProps) {
  const { t } = useTranslation("flashcards");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRetract, setConfirmRetract] = useState(false);
  const isPublished = set.publishedAt !== null;

  return (
    <article
      className="relative isolate flex min-h-40 flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-border-hi/80 hover:shadow-md"
      style={{ animation: "var(--animate-fade-in-up)" }}
    >
      <Layers aria-hidden="true" className="pointer-events-none absolute -bottom-8 -right-6 h-28 w-28 rotate-12 text-primary-300 opacity-[0.05]" />
      <div className="relative flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
          <Layers size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-txt-1">{set.name}</p>
          <p className="truncate text-xs text-txt-3">
            {set.subjectName} {set.subjectAcademicYear}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="shrink-0 text-warn"
          icon={<Trash size={14} />}
          onClick={() => setConfirmDelete(true)}
          title={t("published.delete")}
          aria-label={t("published.delete")}
        />
      </div>

      <div className="relative flex flex-wrap items-center gap-1.5">
        <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-2xs text-txt-3">
          {t("list.cardCount", { count: set.cardCount })}
        </span>
        {isPublished ? (
          <span className="flex items-center gap-1 rounded-full border border-primary-300/20 bg-primary-300/8 px-2 py-0.5 text-2xs text-primary-300">
            <Eye size={10} />
            {t("published.visibleBadge")}
          </span>
        ) : (
          <span className="rounded-full border border-border bg-ink-300 px-2 py-0.5 text-2xs text-txt-4">
            {t("published.draftBadge")}
          </span>
        )}
      </div>

      <div className="relative mt-auto flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
        <Button variant="primary" size="sm" icon={<ArrowRight size={13} />} onClick={onOpen}>
          {t("published.review")}
        </Button>
        {isPublished ? (
          <Button
            variant="secondary"
            size="sm"
            loading={isUpdating}
            icon={<EyeOff size={13} />}
            onClick={() => setConfirmRetract(true)}
          >
            {t("published.retract")}
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            loading={isUpdating}
            icon={<Eye size={13} />}
            onClick={() => onTogglePublished(true)}
          >
            {t("published.release")}
          </Button>
        )}
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t("published.deleteTitle", { name: set.name })}
          description={t("published.deleteDescription")}
          confirmLabel={t("published.deleteConfirm")}
          danger
          icon={<Trash size={16} />}
          onConfirm={() => { onDelete(); setConfirmDelete(false); }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {confirmRetract && (
        <ConfirmDialog
          title={t("published.retractTitle", { name: set.name })}
          description={t("published.retractDescription")}
          confirmLabel={t("published.retractConfirm")}
          icon={<Eye size={16} />}
          onConfirm={() => { onTogglePublished(false); setConfirmRetract(false); }}
          onCancel={() => setConfirmRetract(false)}
        />
      )}
    </article>
  );
}
