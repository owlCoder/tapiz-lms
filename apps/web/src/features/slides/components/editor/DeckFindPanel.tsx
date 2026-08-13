import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { Slide } from "../../models";
import { findDeckMatches, replaceAllInText, type DeckMatch } from "./deckFind";

interface Props {
  slides: Slide[];
  editable: boolean;
  onClose: () => void;
  /** Focuses a match: selects its slide, then its element. */
  onGoToMatch: (match: DeckMatch) => void;
  /** Rewrites one element's (or cell's) whole text. */
  onReplaceIn: (match: DeckMatch, nextText: string) => void;
}

/**
 * Deck-wide find & replace.
 *
 * Unlike the Docs panel this cannot decorate the canvas — slide text is rendered from a Tiptap doc
 * into absolutely-positioned boxes, not a ProseMirror view — so it navigates by selecting the
 * matching element instead of highlighting the substring in place.
 */
export function DeckFindPanel({ slides, editable, onClose, onGoToMatch, onReplaceIn }: Props) {
  const { t } = useTranslation("slides");
  const [term, setTerm] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [active, setActive] = useState(0);

  const matches = useMemo(
    () => findDeckMatches(slides, term, caseSensitive),
    [slides, term, caseSensitive],
  );

  // The list shrinks as replacements land, so the index is clamped rather than trusted.
  const activeIndex = matches.length === 0 ? -1 : Math.min(active, matches.length - 1);

  const go = (delta: number) => {
    if (!matches.length) return;
    const next = (activeIndex + delta + matches.length) % matches.length;
    setActive(next);
    onGoToMatch(matches[next]);
  };

  const replaceCurrent = () => {
    const match = matches[activeIndex];
    if (!match) return;
    onReplaceIn(match, replaceAllInText(match.text, term, replacement, caseSensitive));
  };

  const replaceEverywhere = () => {
    /*
     * Deduplicated by element/cell: one element can hold several matches, and each
     * `replaceAllInText` call already rewrites every occurrence inside that element. Without this,
     * an element with two matches would be rewritten twice, the second time from stale text.
     */
    const seen = new Set<string>();
    for (const match of matches) {
      const key = `${match.elementId}:${match.cellIndex ?? "-"}`;
      if (seen.has(key)) continue;
      seen.add(key);
      onReplaceIn(match, replaceAllInText(match.text, term, replacement, caseSensitive));
    }
  };

  return (
    <div className="slides-find-panel">
      <Input
        value={term}
        autoFocus
        placeholder={t("find.placeholder")}
        onChange={(event) => { setTerm(event.target.value); setActive(0); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") { onClose(); return; }
          if (event.key !== "Enter") return;
          event.preventDefault();
          go(event.shiftKey ? -1 : 1);
        }}
        className="h-8 w-48 text-xs"
      />

      <span className="min-w-16 text-center text-2xs tabular-nums text-txt-4">
        {term
          ? matches.length > 0
            ? t("find.counter", { index: activeIndex + 1, total: matches.length })
            : t("find.noMatches")
          : null}
      </span>

      <button type="button" title={t("find.previous")} disabled={!matches.length} onClick={() => go(-1)}>
        <Icon.ChevronUp size={15} />
      </button>
      <button type="button" title={t("find.next")} disabled={!matches.length} onClick={() => go(1)}>
        <Icon.ChevronDown size={15} />
      </button>
      <button
        type="button"
        title={t("find.caseSensitive")}
        aria-pressed={caseSensitive}
        className={caseSensitive ? "is-active" : undefined}
        onClick={() => setCaseSensitive((value) => !value)}
      >
        <span className="text-2xs font-semibold">Aa</span>
      </button>

      {editable ? (
        <>
          <span className="slides-find-divider" />
          <Input
            value={replacement}
            placeholder={t("find.replacePlaceholder")}
            onChange={(event) => setReplacement(event.target.value)}
            className="h-8 w-44 text-xs"
          />
          <button type="button" disabled={activeIndex < 0} onClick={replaceCurrent}>
            <span className="px-1 text-2xs font-medium">{t("find.replace")}</span>
          </button>
          <button type="button" disabled={!matches.length} onClick={replaceEverywhere}>
            <span className="px-1 text-2xs font-medium">{t("find.replaceAll")}</span>
          </button>
        </>
      ) : null}

      <button type="button" title={t("find.close")} onClick={onClose} className="ml-auto">
        <Icon.X size={15} />
      </button>
    </div>
  );
}
