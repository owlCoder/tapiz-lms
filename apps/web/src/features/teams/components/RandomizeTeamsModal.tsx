import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, FormError, InfoBanner, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useRandomizeTeams } from "../hooks/useTeams";

interface RandomizeTeamsModalProps {
  subjectId: number;
  unassignedCount: number;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

type Mode = "size" | "count";

export function RandomizeTeamsModal({ subjectId, unassignedCount, isOpen, onDone }: RandomizeTeamsModalProps) {
  const { t } = useTranslation("subjects");
  const { resolveApiError } = useApiError();

  const [mode, setMode] = useState<Mode>("size");
  const [value, setValue] = useState("3");
  const [namePrefix, setNamePrefix] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate, isPending } = useRandomizeTeams(subjectId);

  const handleSubmit = () => {
    setError(null);
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1) { setError(t("teams.randomize.valueInvalid")); return; }
    mutate(
      {
        teamSize: mode === "size" ? n : undefined,
        teamCount: mode === "count" ? n : undefined,
        namePrefix: namePrefix.trim() || undefined,
      },
      {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("teams.randomize.error"))),
      },
    );
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={t("teams.randomize.title")}
      subtitle={t("teams.randomize.subtitle", { count: unassignedCount })}
      icon={<Icon.Repeat size={18} className="text-primary-300" />}
      width="md"
      closeLabel={t("teams.randomize.cancel")}
      footer={
        <div className="flex gap-2">
          <Button fullWidth icon={<Icon.Repeat size={14} />} loading={isPending} onClick={handleSubmit}>
            {t("teams.randomize.confirm")}
          </Button>
          <Button variant="secondary" fullWidth onClick={() => onDone(false)}>
            {t("teams.randomize.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <InfoBanner text={t("teams.randomize.info")} />

        <div className="grid grid-cols-2 gap-2">
          <label className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-xs font-semibold ${mode === "size" ? "border-primary-300 text-txt-1" : "border-border-hi text-txt-3"}`}>
            <input type="radio" checked={mode === "size"} onChange={() => setMode("size")} className="accent-primary-300" />
            {t("teams.randomize.bySize")}
          </label>
          <label className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-xs font-semibold ${mode === "count" ? "border-primary-300 text-txt-1" : "border-border-hi text-txt-3"}`}>
            <input type="radio" checked={mode === "count"} onChange={() => setMode("count")} className="accent-primary-300" />
            {t("teams.randomize.byCount")}
          </label>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {mode === "size" ? t("teams.randomize.sizeLabel") : t("teams.randomize.countLabel")}
          </label>
          <input
            type="number"
            min={1}
            max={100}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("teams.randomize.prefixLabel")}</label>
          <input
            type="text"
            value={namePrefix}
            onChange={(e) => setNamePrefix(e.target.value)}
            placeholder={t("teams.randomize.prefixPlaceholder")}
            maxLength={80}
            className="w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
          />
        </div>

        <FormError message={error} />
      </div>
    </SidePanel>
  );
}
