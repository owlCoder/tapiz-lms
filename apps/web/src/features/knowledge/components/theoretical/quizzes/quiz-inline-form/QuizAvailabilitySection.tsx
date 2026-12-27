import {
  Button,
  CalendarCheck,
  FormError,
  InfoBanner,
  Save,
  Spinner,
  Trash,
  Users,
} from "@tapizlabs/ui";
import type { TeamWindowRow } from "./useQuizAvailabilityManager";
import { DateTimeField } from "../../../../../../shared/components/ui/date/DateTimeField";

interface QuizAvailabilitySectionProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  rows: TeamWindowRow[];
  isLoading: boolean;
  savingTeamId: number | null;
  errorMessage: string | null;
  onChange: (teamId: number, field: "opensAt" | "closesAt", value: string) => void;
  onSave: (row: TeamWindowRow) => void;
  onClear: (row: TeamWindowRow) => void;
  isDirty: (row: TeamWindowRow) => boolean;
}

/**
 * Per-team availability windows (#52). Presentational only — all data and mutations come from
 * `useQuizAvailabilityManager` via props.
 *
 * The copy is deliberately explicit that a group's window REPLACES the quiz's own window rather
 * than extending it, because that is the one thing an assistant could get wrong here: setting a
 * later window for one group must not be read as "this group gets both slots".
 */
export function QuizAvailabilitySection({
  t,
  rows,
  isLoading,
  savingTeamId,
  errorMessage,
  onChange,
  onSave,
  onClear,
  isDirty,
}: QuizAvailabilitySectionProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 text-txt-3">
          <CalendarCheck size={16} />
        </span>
        <div className="space-y-1">
          <p className="text-xs font-semibold text-txt-3">{t("quiz.availability.title")}</p>
          <p className="text-xs-plus text-txt-4">{t("quiz.availability.description")}</p>
        </div>
      </div>

      <InfoBanner variant="warn" text={t("quiz.availability.replacesWarning")} />

      {errorMessage && <FormError message={errorMessage} />}

      {isLoading ? (
        <div className="flex justify-center py-4">
          <Spinner />
        </div>
      ) : rows.length === 0 ? (
        <div className="flex items-center gap-2 py-2 text-xs-plus text-txt-4">
          <Users size={14} />
          <span>{t("quiz.availability.noTeams")}</span>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row) => {
            const isSaving = savingTeamId === row.teamId;
            return (
              <li key={row.teamId}>
                <div className="space-y-2 rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs-plus font-semibold text-txt-2">{row.teamName}</span>
                    <span className="shrink-0 text-2xs text-txt-4">
                      {row.hasOverride
                        ? t("quiz.availability.usingCustomWindow")
                        : t("quiz.availability.usingQuizWindow")}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-2xs font-semibold text-txt-3">
                        {t("quiz.opensAt")}
                      </label>
                      <DateTimeField
                        value={row.opensAt}
                        onChange={(value) => onChange(row.teamId, "opensAt", value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-2xs font-semibold text-txt-3">
                        {t("quiz.closesAt")}
                      </label>
                      <DateTimeField
                        value={row.closesAt}
                        defaultTime="23:59"
                        onChange={(value) => onChange(row.teamId, "closesAt", value)}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      icon={<Save size={13} />}
                      loading={isSaving}
                      disabled={!isDirty(row) || isSaving}
                      onClick={() => onSave(row)}
                    >
                      {t("quiz.availability.saveWindow")}
                    </Button>
                    {row.hasOverride && (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Trash size={13} />}
                        disabled={isSaving}
                        onClick={() => onClear(row)}
                      >
                        {t("quiz.availability.useQuizWindow")}
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
