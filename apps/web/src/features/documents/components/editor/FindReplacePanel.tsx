import { useEffect, useReducer, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { findReplacePluginKey } from "./findReplaceExtension";
import { RibbonActionButton, RibbonGroup, RibbonSeparator, Row, ToolbarButton } from "./ribbonPrimitives";

interface Props {
  editor: Editor | null;
  editable: boolean;
}

/** Find & replace for the Review tab: term, replacement, match counter and navigation. */
export function FindReplacePanel({ editor, editable }: Props) {
  const { t } = useTranslation("documents");
  const [term, setTerm] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);

  // The plugin's match list lives in ProseMirror state, outside React.
  const [, force] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", force);
    return () => { editor.off("transaction", force); };
  }, [editor]);

  // Re-run the search whenever the term or case flag changes.
  useEffect(() => {
    if (!editor) return;
    editor.commands.setSearchTerm(term, caseSensitive);
  }, [editor, term, caseSensitive]);

  // Drop highlights when the panel unmounts, so leaving the tab does not leave the document lit up.
  useEffect(() => () => { editor?.commands.clearSearch(); }, [editor]);

  if (!editor) return null;

  const search = findReplacePluginKey.getState(editor.state);
  const total = search?.matches.length ?? 0;
  const active = search?.active ?? -1;

  return (
    <>
      <RibbonSeparator />
      <RibbonGroup label={t("find.title")}>
        <Row>
          <Input
            value={term}
            placeholder={t("find.placeholder")}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              // Shift+Enter walks backwards, the convention in every find bar.
              editor.commands.cycleMatch(event.shiftKey ? -1 : 1);
            }}
            className="h-8 w-44 text-xs"
          />
          <span className="min-w-16 px-1 text-center text-2xs tabular-nums text-txt-4">
            {term
              ? total > 0
                ? t("find.counter", { index: active + 1, total })
                : t("find.noMatches")
              : null}
          </span>
          <ToolbarButton
            title={t("find.previous")}
            disabled={total === 0}
            onClick={() => editor.commands.cycleMatch(-1)}
          >
            <Icon.ChevronUp size={15} />
          </ToolbarButton>
          <ToolbarButton
            title={t("find.next")}
            disabled={total === 0}
            onClick={() => editor.commands.cycleMatch(1)}
          >
            <Icon.ChevronDown size={15} />
          </ToolbarButton>
          <ToolbarButton
            title={t("find.caseSensitive")}
            active={caseSensitive}
            onClick={() => setCaseSensitive((value) => !value)}
          >
            <span className="text-2xs font-semibold">Aa</span>
          </ToolbarButton>
        </Row>
      </RibbonGroup>

      {editable ? (
        <>
        <RibbonSeparator />
        <RibbonGroup label={t("find.replaceTitle")}>
          <Row>
            <Input
              value={replacement}
              placeholder={t("find.replacePlaceholder")}
              onChange={(event) => setReplacement(event.target.value)}
              className="h-8 w-44 text-xs"
            />
            <RibbonActionButton
              title={t("find.replace")}
              label={t("find.replace")}
              disabled={total === 0 || active < 0}
              onClick={() => editor.commands.replaceActive(replacement)}
            >
              <Icon.Repeat size={14} />
            </RibbonActionButton>
            <RibbonActionButton
              title={t("find.replaceAll")}
              label={t("find.replaceAll")}
              disabled={total === 0}
              onClick={() => editor.commands.replaceAllMatches(replacement)}
            >
              <Icon.Repeat size={14} className="rotate-180" />
            </RibbonActionButton>
          </Row>
        </RibbonGroup>
        </>
      ) : null}
    </>
  );
}
