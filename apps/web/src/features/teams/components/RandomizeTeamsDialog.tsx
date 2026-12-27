import { useState } from "react";
import { BaseModal, Button, FormError, Input, Layers, Repeat, Users, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";
import { SettingRow } from "../../../shared/components/ui/SettingRow";
import { Stepper } from "../../../shared/components/ui/Stepper";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useRandomizeTeams } from "../hooks/useTeams";
import { splitPlan, type SplitMode } from "../models/teams";

interface RandomizeTeamsDialogProps {
  subjectId: number;
  unassignedCount: number;
  onClose: () => void;
  onDone: () => void;
}

/** Splits everyone without a team into new teams, showing their sizes before it happens. */
export function RandomizeTeamsDialog({ subjectId, unassignedCount, onClose, onDone }: RandomizeTeamsDialogProps) {
  const { t } = useNamespace("subjects");
  const { resolveApiError } = useApiError();
  const randomize = useRandomizeTeams(subjectId);
  const [mode, setMode] = useState<SplitMode>("size");
  const [amounts, setAmounts] = useState<Record<SplitMode, number>>({ size: 3, count: 4 });
  const [prefix, setPrefix] = useState("");
  const [error, setError] = useState<string | null>(null);
  const plan = splitPlan(unassignedCount, mode, amounts[mode]);

  const submit = async () => {
    setError(null);
    try {
      await randomize.mutateAsync({
        teamSize: mode === "size" ? amounts.size : undefined,
        teamCount: mode === "count" ? amounts.count : undefined,
        namePrefix: prefix.trim() || undefined,
      });
      onDone();
    } catch (failure) {
      setError(resolveApiError(failure, t("teams.randomize.error")));
    }
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      icon={<Repeat size={18} />}
      title={t("teams.randomize.title")}
      subtitle={t("teams.randomize.subtitle", { value: unassignedCount })}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} disabled={randomize.isPending} onClick={onClose}>{t("teams.cancel")}</Button>
          <Button variant="primary" icon={<Repeat size={15} />} loading={randomize.isPending} disabled={plan.length === 0} onClick={() => void submit()}>
            {t("teams.randomize.confirm", { count: plan.length })}
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <FormError message={error} />
        <SegmentedTabs
          activeId={mode}
          onChange={setMode}
          items={[
            { id: "size", label: t("teams.randomize.bySize"), icon: <Users size={14} /> },
            { id: "count", label: t("teams.randomize.byCount"), icon: <Layers size={14} /> },
          ]}
        />
        <div>
          <SettingRow label={t(mode === "size" ? "teams.randomize.sizeLabel" : "teams.randomize.countLabel")}>
            <Stepper
              label={t(mode === "size" ? "teams.randomize.sizeLabel" : "teams.randomize.countLabel")}
              value={amounts[mode]}
              min={1}
              max={100}
              decreaseLabel={t("form.less")}
              increaseLabel={t("form.more")}
              onChange={(value) => setAmounts((current) => ({ ...current, [mode]: value }))}
            />
          </SettingRow>
        </div>
        <div>
          <label className="label" htmlFor="team-prefix">{t("teams.randomize.prefixLabel")}</label>
          <Input id="team-prefix" value={prefix} maxLength={80} placeholder={t("teams.randomize.prefixPlaceholder")} onChange={(event) => setPrefix(event.target.value)} />
        </div>
        <div className="rounded-xl bg-ink-300 p-3">
          <p className="text-sm font-semibold text-txt-1">{t("teams.randomize.preview", { count: plan.length })}</p>
          <ul className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
            {plan.map((size, index) => (
              <li key={index} title={t("teams.memberCount", { count: size })} className="grid size-9 place-items-center rounded-[10px] bg-ink-200 font-mono text-sm font-bold text-txt-1">
                {size}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-txt-3">{t("teams.randomize.previewHint")}</p>
        </div>
      </div>
    </BaseModal>
  );
}
