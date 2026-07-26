import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { DeckNodeDto, DeckTreeDto } from "../models";
import { DECK_TEMPLATES, getDeckTemplate } from "../templates/deckTemplates";

interface DeckListProps {
  tree: DeckTreeDto | undefined;
  isLoading: boolean;
  activeDeckId: number | null;
  deletingDeckId: number | null;
  onCreate: () => void;
  onSelect: (id: number) => void;
  onDelete: (id: number) => Promise<void>;
  onDuplicate: (id: number) => Promise<void>;
}

interface DeckContextState {
  deck: DeckNodeDto;
  editable: boolean;
  x: number;
  y: number;
}

function DeckContextMenu({
  state,
  onClose,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  state: DeckContextState;
  onClose: () => void;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation("slides");
  const left = Math.max(8, Math.min(state.x, window.innerWidth - 224));
  const top = Math.max(8, Math.min(state.y, window.innerHeight - 154));

  useEffect(() => {
    const close = () => onClose();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("blur", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("blur", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const action = (callback: () => void) => {
    callback();
    onClose();
  };

  return createPortal(
    <div
      role="menu"
      aria-label={state.deck.title}
      onPointerDown={(event) => event.stopPropagation()}
      className="slides-context-menu fixed z-[10020] w-52 rounded-xl border border-border/70 bg-ink-100/98 p-1.5 shadow-2xl backdrop-blur-xl"
      style={{ left, top }}
    >
      <div className="mb-1 truncate border-b border-border/60 px-2.5 py-2 text-2xs font-semibold text-txt-4">
        {state.deck.title}
      </div>
      <button
        type="button"
        role="menuitem"
        autoFocus
        onClick={() => action(onOpen)}
        className="flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs text-txt-2 hover:bg-ink-300 hover:text-txt-1"
      >
        <Icon.Presentation size={14} />
        <span className="flex-1">{t("list.open")}</span>
        <kbd className="rounded border border-border/60 bg-ink-300/70 px-1.5 py-0.5 font-mono text-3xs text-txt-4">Enter</kbd>
      </button>
      <button
        type="button"
        role="menuitem"
        disabled={!state.editable}
        onClick={() => action(onDuplicate)}
        className="flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs text-txt-2 hover:bg-ink-300 hover:text-txt-1 disabled:pointer-events-none disabled:opacity-35"
      >
        <Icon.Copy size={14} />
        <span className="flex-1">{t("list.duplicate")}</span>
      </button>
      <div className="my-1 h-px bg-border/60" />
      <button
        type="button"
        role="menuitem"
        disabled={!state.editable || state.deck.locked}
        onClick={() => action(onDelete)}
        className="flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs text-signal-400 hover:bg-signal-400/8 disabled:pointer-events-none disabled:opacity-35"
      >
        <Icon.Trash size={14} />
        <span className="flex-1">{t("list.delete")}</span>
        <kbd className="rounded border border-border/60 bg-ink-300/70 px-1.5 py-0.5 font-mono text-3xs text-txt-4">Del</kbd>
      </button>
    </div>,
    document.body,
  );
}

function DeckRow({
  deck, active, deleting, onSelect, onDelete, onDuplicate, onContextMenu,
}: {
  deck: DeckNodeDto;
  active: boolean;
  deleting: boolean;
  onSelect: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onContextMenu: (event: React.MouseEvent) => void;
}) {
  const { t } = useTranslation("slides");
  const theme = deck.themeId
    ? getDeckTemplate(deck.themeId)
    : deck.slideCount === 29
      ? getDeckTemplate("mint-signal")
      : DECK_TEMPLATES[deck.id % DECK_TEMPLATES.length];
  return (
    <div
      onContextMenu={onContextMenu}
      className={`group flex items-center gap-2 rounded-xl border px-2.5 py-2.5 transition ${
        active
          ? "border-primary-300/20 bg-primary-300/10 text-txt-1"
          : "border-transparent text-txt-2 hover:bg-ink-200/50"
      } ${deleting ? "pointer-events-none opacity-55" : ""}`}
    >
      <button type="button" onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <span
          className="slides-deck-theme-icon"
          style={{ background: theme.palette.background, borderColor: `${theme.palette.ink}35` }}
          aria-hidden="true"
        >
          <i style={{ background: theme.palette.accent }} />
          <i style={{ background: theme.palette.ink }} />
          <i style={{ background: theme.palette.secondary }} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm">{deck.title}</span>
            {deck.locked ? (
              <Icon.Lock
                size={12}
                className="shrink-0 text-primary-300"
                aria-label={t("lock.badge")}
              />
            ) : null}
          </span>
          <span className="block text-xs text-txt-4">
            {deck.locked
              ? t("lock.listMeta", { count: deck.slideCount })
              : t("list.slideCount", { count: deck.slideCount })}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 gap-0.5 opacity-0 transition group-hover:opacity-100">
        {deleting ? (
          <span className="flex h-7 w-7 items-center justify-center text-txt-4">
            <Icon.RefreshCw size={14} className="animate-spin" />
          </span>
        ) : null}
        {onDuplicate ? (
          <button
            type="button" onClick={onDuplicate} title={t("list.duplicate")}
            className="flex h-7 w-7 items-center justify-center rounded text-txt-4 hover:text-txt-1"
          >
            <Icon.Copy size={13} />
          </button>
        ) : null}
        {/* A locked deck cannot be deleted server-side, so the action is withheld
            rather than shown and refused. */}
        {onDelete && !deck.locked ? (
          <button
            type="button" onClick={onDelete} title={t("list.delete")}
            className="flex h-7 w-7 items-center justify-center rounded text-txt-4 hover:text-signal-400"
          >
            <Icon.Trash size={13} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function DeckList({
  tree,
  isLoading,
  activeDeckId,
  deletingDeckId,
  onCreate,
  onSelect,
  onDelete,
  onDuplicate,
}: DeckListProps) {
  const { t } = useTranslation("slides");
  const [contextMenu, setContextMenu] = useState<DeckContextState | null>(null);

  const mine = tree?.mine.decks ?? [];
  const shared = tree?.shared.decks ?? [];

  return (
    <div className="flex h-full w-58 shrink-0 flex-col border-r border-border/60 bg-ink-200/65">
      <div className="px-3 pb-2 pt-3">
        <span>
          <span className="block text-2xs font-bold uppercase tracking-[0.14em] text-primary-300">
            Tapiz Decks
          </span>
          <span className="mt-0.5 block text-sm font-semibold text-txt-1">{t("list.title")}</span>
        </span>
      </div>

      <div className="mx-3 mb-2 h-px bg-border/60" />

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {isLoading ? (
          <div className="px-2 py-3 text-sm text-txt-4">{t("list.loading")}</div>
        ) : null}

        {!isLoading && !mine.length && !shared.length ? (
          <div className="mx-1 mt-5 rounded-2xl border border-dashed border-border/70 bg-ink-100/75 px-4 py-6 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-300/10 text-primary-300">
              <Icon.Grid size={19} />
            </span>
            <strong className="mt-3 block text-sm font-semibold text-txt-1">{t("list.emptyTitle")}</strong>
            <span className="mt-1 block text-xs leading-5 text-txt-4">{t("list.emptyDescription")}</span>
            <button
              type="button"
              onClick={onCreate}
              className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary-300 px-3 text-2xs font-semibold text-ink-000 transition hover:bg-primary-400"
            >
              <Icon.Plus size={13} />
              {t("list.create")}
            </button>
          </div>
        ) : null}

        {mine.map((deck) => (
          <DeckRow
            key={deck.id}
            deck={deck}
            active={deck.id === activeDeckId}
            deleting={deck.id === deletingDeckId}
            onSelect={() => onSelect(deck.id)}
            onDuplicate={() => void onDuplicate(deck.id)}
            onDelete={() => void onDelete(deck.id)}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setContextMenu({ deck, editable: true, x: event.clientX, y: event.clientY });
            }}
          />
        ))}

        {shared.length ? (
          <>
            <div className="px-2 pt-3 text-xs font-semibold uppercase tracking-wide text-txt-4">
              {t("list.sharedWithMe")}
            </div>
            {shared.map((deck) => (
              <DeckRow
                key={deck.id}
                deck={deck}
                active={deck.id === activeDeckId}
                deleting={false}
                onSelect={() => onSelect(deck.id)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setContextMenu({ deck, editable: false, x: event.clientX, y: event.clientY });
                }}
              />
            ))}
          </>
        ) : null}
      </div>
      {contextMenu ? (
        <DeckContextMenu
          state={contextMenu}
          onClose={() => setContextMenu(null)}
          onOpen={() => onSelect(contextMenu.deck.id)}
          onDuplicate={() => void onDuplicate(contextMenu.deck.id)}
          onDelete={() => void onDelete(contextMenu.deck.id)}
        />
      ) : null}
    </div>
  );
}
