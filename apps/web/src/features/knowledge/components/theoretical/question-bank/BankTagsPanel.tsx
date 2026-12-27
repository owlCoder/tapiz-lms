import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { Button, Check, ConfirmDialog, Edit, Plus, Trash, X } from "@tapizlabs/ui";
import { qk } from "../../../../../shared/queryKeys";
import { useToast } from "../../../../../shared/hooks/useToast";
import type { QuestionTagDto } from "../../../models/QuestionBank";

interface Props { bankId: number; }

const DEFAULT_COLOR = "#3b7fd4";
const COLOR_INPUT = "h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-ink-200 p-1";

export function BankTagsPanel({ bankId }: Props) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(DEFAULT_COLOR);
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingColor, setEditingColor] = useState(DEFAULT_COLOR);
  const [confirmDeleteTag, setConfirmDeleteTag] = useState<QuestionTagDto | null>(null);

  const { data: tags = [] } = useQuery({
    queryKey: qk.bankTags(bankId),
    queryFn: () => bankService.listTags(bankId).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => bankService.createTag(bankId, newName.trim(), newColor),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.bankTags(bankId) });
      setNewName("");
      showToast(t("banks.tags.createSuccess"), true);
    },
    onError: () => showToast(t("banks.tags.createError"), false),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { tagId: number; name: string; color: string }) =>
      bankService.updateTag(payload.tagId, payload.name, payload.color),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.bankTags(bankId) });
      qc.invalidateQueries({ queryKey: qk.bankQuestions(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      setEditingTagId(null);
      showToast(t("banks.tags.updateSuccess"), true);
    },
    onError: () => showToast(t("banks.tags.updateError"), false),
  });

  const deleteMutation = useMutation({
    mutationFn: (tagId: number) => bankService.deleteTag(tagId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.bankTags(bankId) });
      qc.invalidateQueries({ queryKey: qk.bankQuestions(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      setConfirmDeleteTag(null);
      showToast(t("banks.tags.deleteSuccess"), true);
    },
    onError: () => showToast(t("banks.tags.deleteError"), false),
  });

  const add = () => { if (newName.trim()) createMutation.mutate(); };

  return (
    <div className="space-y-3 text-left">
      {tags.length === 0 ? (
        <p className="text-sm text-txt-3">{t("banks.tags.empty")}</p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-border">
          {tags.map((tag: QuestionTagDto) => (
            <li key={tag.id} className="flex items-center gap-2 border-t border-border px-3 py-2 first:border-t-0">
              {editingTagId === tag.id ? (
                <>
                  <input type="color" aria-label={t("banks.tags.colorLabel")} className={COLOR_INPUT} value={editingColor} onChange={(event) => setEditingColor(event.target.value)} />
                  <input aria-label={t("banks.tags.namePlaceholder")} className="input-field min-w-0 flex-1" value={editingName} onChange={(event) => setEditingName(event.target.value)} />
                  <Button size="sm" icon={<Check size={15} />} disabled={!editingName.trim()} title={t("banks.tags.saveEdit")} aria-label={t("banks.tags.saveEdit")} onClick={() => updateMutation.mutate({ tagId: tag.id, name: editingName.trim(), color: editingColor })} />
                  <Button size="sm" variant="secondary" icon={<X size={15} />} title={t("banks.cancel")} aria-label={t("banks.cancel")} onClick={() => setEditingTagId(null)} />
                </>
              ) : (
                <>
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{tag.name}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Edit size={15} />}
                    title={t("banks.tags.editTitle")}
                    aria-label={`${t("banks.tags.editTitle")}: ${tag.name}`}
                    onClick={() => { setEditingTagId(tag.id); setEditingName(tag.name); setEditingColor(tag.color); }}
                  />
                  <Button size="sm" variant="ghost" icon={<Trash size={15} />} title={t("banks.tags.deleteTitle")} aria-label={`${t("banks.tags.deleteTitle")}: ${tag.name}`} onClick={() => setConfirmDeleteTag(tag)} />
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <input type="color" aria-label={t("banks.tags.colorLabel")} className={COLOR_INPUT} value={newColor} onChange={(event) => setNewColor(event.target.value)} />
        <input
          className="input-field min-w-0 flex-1"
          placeholder={t("banks.tags.namePlaceholder")}
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") add(); }}
        />
        <Button icon={<Plus size={15} />} disabled={!newName.trim()} loading={createMutation.isPending} onClick={add}>
          {t("banks.tags.add")}
        </Button>
      </div>

      {confirmDeleteTag && (
        <ConfirmDialog
          title={t("banks.tags.deleteTitle")}
          description={t("banks.tags.deleteDesc", { name: confirmDeleteTag.name })}
          confirmLabel={t("banks.deleteQuestionConfirm")}
          danger
          icon={<Trash size={20} className="text-warn" />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDeleteTag.id)}
          onCancel={() => setConfirmDeleteTag(null)}
        />
      )}
    </div>
  );
}
