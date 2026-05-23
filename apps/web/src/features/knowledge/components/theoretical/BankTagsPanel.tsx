import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bankService } from "../../services/knowledgeService";
import { qk } from "../../../../shared/queryKeys";
import type { QuestionTagDto } from "../../models/QuestionBank";
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";
import styles from "./BankTagsPanel.module.css";

interface Props { bankId: number; }

export function BankTagsPanel({ bankId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#6366f1");

  const { data: tags = [] } = useQuery({
    queryKey: qk.bankTags(bankId),
    queryFn: () => bankService.listTags(bankId).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => bankService.createTag(bankId, newName.trim(), newColor),
    onSuccess: () => { qc.invalidateQueries({ queryKey: qk.bankTags(bankId) }); setNewName(""); },
  });

  const deleteMutation = useMutation({
    mutationFn: (tagId: number) => bankService.deleteTag(tagId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.bankTags(bankId) }),
  });

  return (
    <div className={styles.panel}>
      <h3 className={styles.title}>{t("banks.tags.panelTitle")}</h3>

      <div className={styles.tagList}>
        {tags.length === 0 && <span className={styles.empty}>{t("banks.tags.empty")}</span>}
        {tags.map((tag: QuestionTagDto) => (
          <span key={tag.id} className={styles.tag} style={{ borderColor: tag.color, color: tag.color }}>
            {tag.name}
            <button
              className={styles.tagDelete}
              onClick={() => deleteMutation.mutate(tag.id)}
              title={t("banks.tags.deleteTitle")}
            >×</button>
          </span>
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
    </div>
  );
}
