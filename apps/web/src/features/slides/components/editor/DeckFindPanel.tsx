import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ChevronDown, ChevronUp, Input, Repeat, X } from "@tapizlabs/ui";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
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
    <div className="absolute right-3 top-3 z-20 w-80 max-w-[calc(100%-1.5rem)] space-y-2 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-2.5 shadow-(--tapiz-shadow-md)">
      <div className="flex items-center gap-1">
        <Input
          value={term}
          autoFocus
          placeholder={t("find.placeholder")}
          aria-label={t("find.placeholder")}
          onChange={(event) => { setTerm(event.target.value); setActive(0); }}
          onKeyDown={(event) => {
            if (event.key === "Escape") { onClose(); return; }
            if (event.key !== "Enter") return;
            event.preventDefault();
            go(event.shiftKey ? -1 : 1);
          }}
          className="min-w-0 flex-1"
        />
        <ToolButton title={t("find.previous")} disabled={!matches.length} onClick={() => go(-1)}><ChevronUp size={15} /></ToolButton>
        <ToolButton title={t("find.next")} disabled={!matches.length} onClick={() => go(1)}><ChevronDown size={15} /></ToolButton>
        <ToolButton title={t("find.caseSensitive")} active={caseSensitive} onClick={() => setCaseSensitive((value) => !value)}><span className="text-xs font-semibold">Aa</span></ToolButton>
        <ToolButton title={t("find.close")} onClick={onClose}><X size={15} /></ToolButton>
      </div>
      {term && <p className="px-1 text-xs tabular-nums text-txt-3">{matches.length > 0 ? t("find.counter", { index: activeIndex + 1, total: matches.length }) : t("find.noMatches")}</p>}
      {editable && (
        <div className="space-y-2 border-t border-(--tapiz-card-border) pt-2">
          <Input value={replacement} placeholder={t("find.replacePlaceholder")} aria-label={t("find.replacePlaceholder")} onChange={(event) => setReplacement(event.target.value)} />
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button variant="secondary" size="sm" icon={<Repeat size={14} />} disabled={activeIndex < 0} onClick={replaceCurrent}>{t("find.replace")}</Button>
            <Button variant="secondary" size="sm" icon={<Repeat size={14} />} disabled={!matches.length} onClick={replaceEverywhere}>{t("find.replaceAll")}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
