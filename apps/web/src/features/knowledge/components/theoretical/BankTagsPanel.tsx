import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bankService } from "../../services/knowledgeService";
import { qk } from "../../../../shared/queryKeys";
import { useToast } from "../../../../shared/hooks/useToast";
import type { QuestionTagDto } from "../../models/QuestionBank";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../../../shared/components/icons";
import styles from "./BankTagsPanel.module.css";

interface Props { bankId: number; }

export function BankTagsPanel({ bankId }: Props) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#6366f1");
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingColor, setEditingColor] = useState("#6366f1");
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

  return (
    <div className={styles.panel}>
      <h3 className={styles.title}>{t("banks.tags.panelTitle")}</h3>

      <div className={styles.tagList}>
        {tags.length === 0 && <span className={styles.empty}>{t("banks.tags.empty")}</span>}
        {tags.map((tag: QuestionTagDto) => (
          editingTagId === tag.id ? (
            <span key={tag.id} className={styles.tagEdit}>
              <input
                className={styles.editNameInput}
                value={editingName}
                onChange={(event) => setEditingName(event.target.value)}
              />
              <input
                type="color"
                className={styles.colorPicker}
                value={editingColor}
                onChange={(event) => setEditingColor(event.target.value)}
              />
              <Button
                size="xs"
                icon={<Icon.Check size={12} />}
                onClick={() => updateMutation.mutate({ tagId: tag.id, name: editingName.trim(), color: editingColor })}
                disabled={!editingName.trim()}
                title={t("banks.tags.saveEdit")}
              />
              <Button
                size="xs"
                variant="secondary"
                icon={<Icon.X size={12} />}
                onClick={() => setEditingTagId(null)}
                title={t("banks.cancel")}
              />
            </span>
          ) : (
            <span key={tag.id} className={styles.tag} style={{ borderColor: tag.color, color: tag.color }}>
              {tag.name}
              <button
                className={styles.tagAction}
                onClick={() => {
                  setEditingTagId(tag.id);
                  setEditingName(tag.name);
                  setEditingColor(tag.color);
                }}
                title={t("banks.tags.editTitle")}
              >
                <Icon.Edit size={11} />
              </button>
              <button
                className={styles.tagDelete}
                onClick={() => setConfirmDeleteTag(tag)}
                title={t("banks.tags.deleteTitle")}
              >×</button>
            </span>
          )
        ))}
      </div>

      <div className={styles.addRow}>
        <input
          className={styles.nameInput}
          placeholder={t("banks.tags.namePlaceholder")}
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && newName.trim()) createMutation.mutate(); }}
        />
        <input
          type="color"
          className={styles.colorPicker}
          value={newColor}
          onChange={e => setNewColor(e.target.value)}
        />
        <Button
          size="sm"
          icon={<Icon.Plus size={13} />}
          disabled={!newName.trim()}
          loading={createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          {t("banks.tags.add")}
        </Button>
      </div>

      {confirmDeleteTag && (
        <ConfirmDialog
          title={t("banks.tags.deleteTitle")}
          description={t("banks.tags.deleteDesc", { name: confirmDeleteTag.name })}
          confirmLabel={t("banks.deleteQuestionConfirm")}
          danger
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDeleteTag.id)}
          onCancel={() => setConfirmDeleteTag(null)}
        />
      )}
    </div>
  );
}
