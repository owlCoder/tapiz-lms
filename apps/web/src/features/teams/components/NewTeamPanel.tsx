import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, FormError, InfoBanner, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useScoreColumnOptions } from "../../scoresheet";
import { useCreateTeam } from "../hooks/useTeams";
import { TeamScoreColumnSection } from "./TeamScoreColumnSection";

interface NewTeamPanelProps {
  subjectId: number;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

export function NewTeamPanel({ subjectId, isOpen, onDone }: NewTeamPanelProps) {
  const { t } = useTranslation("subjects");
  const { resolveApiError } = useApiError();
  const { sheets, scoreColumns } = useScoreColumnOptions(subjectId);

  const [name, setName] = useState("");
  const [scoreColumnId, setScoreColumnId] = useState<number | null>(null);
  const [showNewColumnForm, setShowNewColumnForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { mutate, isPending } = useCreateTeam(subjectId);

  const handleSubmit = () => {
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) return;
    mutate(
      { name: trimmed, scoreColumnId },
      {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("teams.createError"))),
      },
    );
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={t("teams.createPanel.title")}
      icon={<Icon.Plus size={18} className="text-primary-300" />}
      closeLabel={t("teams.createPanel.cancel")}
      footer={
        <div className="flex gap-2">
          <Button fullWidth icon={<Icon.Check size={14} />} disabled={!name.trim()} loading={isPending} onClick={handleSubmit}>
            {t("teams.createPanel.confirm")}
          </Button>
          <Button variant="secondary" icon={<Icon.X size={14} />} fullWidth onClick={() => onDone(false)}>
            {t("teams.createPanel.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <InfoBanner text={t("teams.createPanel.info")} />

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("teams.createPanel.nameLabel")}</label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
            placeholder={t("teams.createPanel.namePlaceholder")}
            maxLength={100}
            className="w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
          />
        </div>

        <TeamScoreColumnSection
          t={t}
          scoreColumnId={scoreColumnId}
          onSelect={setScoreColumnId}
          sheets={sheets}
          scoreColumns={scoreColumns}
          showNewColumnForm={showNewColumnForm}
          setShowNewColumnForm={setShowNewColumnForm}
        />

        <FormError message={error} />
      </div>
    </SidePanel>
  );
}
