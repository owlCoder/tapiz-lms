import { useTranslation } from "react-i18next";
import { Plus } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { adminInputClass as inputClass } from "../../../components/adminFormStyles";
import { UpdateRow } from "../UpdateRow";
import type { IncidentUpdatesEditorProps } from "./types";

export function IncidentUpdatesEditor({
  incident,
  editMessages,
  updateTranslations,
  newMessage,
  savingMessage,
  savingTranslations,
  addingUpdate,
  onEditMessage,
  onSaveMessage,
  onChangeTranslations,
  onSaveTranslations,
  onDeleteUpdate,
  onNewMessageChange,
  onAddUpdate,
}: IncidentUpdatesEditorProps) {
  const { t } = useTranslation("admin");

  return (
    <div>
      <div className="font-mono text-[9px] tracking-widest uppercase mb-2 text-txt-4">
        {t("status.updates")}
      </div>
      {incident.updates.length === 0 && (
        <div className="font-mono text-xs py-2 text-txt-4">
          {t("status.noUpdates")}
        </div>
      )}
      <div className="relative">
        {incident.updates.length > 0 && <div className="absolute left-2 top-2 bottom-2 w-px bg-border" />}
        {incident.updates.map((update) => (
          <UpdateRow
            key={update.id}
            upd={update}
            editMessage={editMessages[update.id] ?? update.message}
            onEditMessage={(value) => onEditMessage(update.id, value)}
            onSaveMessage={() => onSaveMessage(update.id)}
            savingMessage={savingMessage}
            translations={updateTranslations[update.id] ?? {}}
            onChangeTranslations={(value) => onChangeTranslations(update.id, value)}
            onSaveTranslations={() => onSaveTranslations(update.id)}
            savingTranslations={savingTranslations}
            onDelete={() => onDeleteUpdate(update.id)}
            saveLabel={t("status.save")}
            saveTranslationLabel={t("status.saveMessageTranslation")}
          />
        ))}
      </div>

      <div className="flex gap-2 mt-1">
        <input
          className={`${inputClass} flex-1`}
          value={newMessage}
          placeholder={t("status.newUpdatePlaceholder")}
          onChange={(e) => onNewMessageChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && newMessage.trim()) {
              onAddUpdate();
            }
          }}
        />
        <Button
          variant="secondary"
          size="xs"
          icon={<Plus size={12} />}
          onClick={onAddUpdate}
          loading={addingUpdate}
          disabled={!newMessage.trim()}
        >
          {t("status.add")}
        </Button>
      </div>
    </div>
  );
}
