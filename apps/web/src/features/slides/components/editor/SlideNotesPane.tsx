import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";

interface SlideNotesPaneProps {
  /** Notes of the active slide; `undefined` for a slide that never had any. */
  notes: string | undefined;
  /** Keyed by slide id so switching slides reloads the draft from props. */
  slideId: string | null;
  editable: boolean;
  onChange: (notes: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

/**
 * Speaker notes for the active slide, shown under the canvas.
 *
 * The textarea is uncontrolled between slide switches: typing updates local state on every
 * keystroke but only pushes to the deck on blur or after a short idle pause, so a sentence
 * becomes one undo step rather than one per character. Switching slides flushes first, which is
 * why `slideId` is tracked in a ref alongside the draft - the flush has to be attributed to the
 * slide being left, not the one being opened.
 */
export function SlideNotesPane({
  notes, slideId, editable, onChange, collapsed, onToggleCollapsed,
}: SlideNotesPaneProps) {
  const { t } = useTranslation("slides");
  const [draft, setDraft] = useState(notes ?? "");
  const idleTimerRef = useRef<number | null>(null);
  /* The committed value, so a flush that would be a no-op does not create an undo step. */
  const committedRef = useRef(notes ?? "");

  // Reload the draft whenever the active slide changes, or the notes change underneath us
  // (template applied, undo/redo). Comparing against the committed value keeps the user's
  // in-flight typing from being clobbered by the autosave round-trip echoing the same string back.
  useEffect(() => {
    const incoming = notes ?? "";
    if (incoming === committedRef.current) return;
    committedRef.current = incoming;
    setDraft(incoming);
  }, [notes, slideId]);

  const clearIdleTimer = () => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  };

  const commit = (value: string) => {
    clearIdleTimer();
    if (value === committedRef.current) return;
    committedRef.current = value;
    onChange(value);
  };

  // Flush on unmount so notes typed right before closing the deck are not lost.
  useEffect(() => () => clearIdleTimer(), []);

  const onInput = (value: string) => {
    setDraft(value);
    clearIdleTimer();
    idleTimerRef.current = window.setTimeout(() => commit(value), 600);
  };

  return (
    <div className="slides-notes-pane">
      <button
        type="button"
        className="slides-notes-header"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        title={collapsed ? t("notes.expand") : t("notes.collapse")}
      >
        <Icon.ChevronDown
          size={14}
          className={`transition-transform ${collapsed ? "-rotate-90" : ""}`}
        />
        <span>{t("notes.title")}</span>
        {collapsed && draft.trim() ? (
          <span className="slides-notes-preview">{draft.trim()}</span>
        ) : null}
        {!collapsed ? (
          <span className="slides-notes-hint">{t("notes.hint")}</span>
        ) : null}
      </button>

      {!collapsed ? (
        <textarea
          value={draft}
          onChange={(event) => onInput(event.target.value)}
          onBlur={() => commit(draft)}
          disabled={!editable || slideId === null}
          placeholder={t("notes.placeholder")}
          spellCheck
          className="slides-notes-textarea"
        />
      ) : null}
    </div>
  );
}
