import { useEffect, useState } from "react";
import { Button, ChevronDown, ChevronUp, Input, Repeat, X } from "@tapizlabs/ui";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import { findReplacePluginKey } from "./findReplaceExtension";

interface FindCardProps {
  editor: Editor;
  editable: boolean;
  onClose: () => void;
}

/** Find and replace, floating over the corner of the page. */
export function FindCard({ editor, editable, onClose }: FindCardProps) {
  const { t } = useTranslation("documents");
  const [term, setTerm] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);

  useEffect(() => {
    editor.commands.setSearchTerm(term, caseSensitive);
  }, [editor, term, caseSensitive]);

  // Closing the card takes the highlights with it.
  useEffect(() => () => { editor.commands.clearSearch(); }, [editor]);

  // The match list lives in the editor's state; the editor re-renders this card on every transaction.
  const search = findReplacePluginKey.getState(editor.state);
  const total = search?.matches.length ?? 0;
  const active = search?.active ?? -1;

  return (
    <div className="absolute right-3 top-14 z-20 w-80 max-w-[calc(100%-1.5rem)] space-y-2 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-2.5 shadow-(--tapiz-shadow-md)">
      <div className="flex items-center gap-1">
        <Input
          autoFocus
          value={term}
          placeholder={t("find.placeholder")}
          aria-label={t("find.placeholder")}
          onChange={(event) => setTerm(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose();
            if (event.key !== "Enter") return;
            event.preventDefault();
            // Shift+Enter walks backwards, the convention in every find bar.
            editor.commands.cycleMatch(event.shiftKey ? -1 : 1);
          }}
          className="min-w-0 flex-1"
        />
        <ToolButton title={t("find.previous")} disabled={total === 0} onClick={() => editor.commands.cycleMatch(-1)}><ChevronUp size={15} /></ToolButton>
        <ToolButton title={t("find.next")} disabled={total === 0} onClick={() => editor.commands.cycleMatch(1)}><ChevronDown size={15} /></ToolButton>
        <ToolButton title={t("find.caseSensitive")} active={caseSensitive} onClick={() => setCaseSensitive((value) => !value)}><span className="text-xs font-semibold">Aa</span></ToolButton>
        <ToolButton title={t("actions.close")} onClick={onClose}><X size={15} /></ToolButton>
      </div>
      {term && <p className="px-1 text-xs tabular-nums text-txt-3">{total > 0 ? t("find.counter", { index: active + 1, total }) : t("find.noMatches")}</p>}
      {editable && (
        <div className="space-y-2 border-t border-(--tapiz-card-border) pt-2">
          <Input value={replacement} placeholder={t("find.replacePlaceholder")} aria-label={t("find.replacePlaceholder")} onChange={(event) => setReplacement(event.target.value)} />
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button variant="secondary" size="sm" icon={<Repeat size={14} />} disabled={total === 0 || active < 0} onClick={() => editor.commands.replaceActive(replacement)}>{t("find.replace")}</Button>
            <Button variant="secondary" size="sm" icon={<Repeat size={14} />} disabled={total === 0} onClick={() => editor.commands.replaceAllMatches(replacement)}>{t("find.replaceAll")}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
