import {
  Button,
  CalendarCheck,
  FormError,
  InfoBanner,
  Save,
  Spinner,
  Surface,
  Trash,
  Users,
} from "@tapizlabs/ui";
import type { TeamWindowRow } from "./useQuizAvailabilityManager";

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
    <Surface radius="lg" padding="md" bordered className="space-y-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 text-primary-300">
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
                <Surface radius="lg" padding="sm" bordered className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs-plus font-semibold text-txt-2">{row.teamName}</span>
                    <span className="shrink-0 text-2xs text-txt-4">
                      {row.hasOverride
                        ? t("quiz.availability.usingCustomWindow")
                        : t("quiz.availability.usingQuizWindow")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-2xs font-semibold text-txt-3">
                        {t("quiz.opensAt")}
                      </label>
                      <input
                        type="datetime-local"
                        value={row.opensAt}
                        onChange={(event) => onChange(row.teamId, "opensAt", event.target.value)}
                        className="rounded-sm w-full border border-border-hi bg-ink-400 px-2.5 py-1.5 text-xs-plus text-txt-1 outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-2xs font-semibold text-txt-3">
                        {t("quiz.closesAt")}
                      </label>
                      <input
                        type="datetime-local"
                        value={row.closesAt}
                        onChange={(event) => onChange(row.teamId, "closesAt", event.target.value)}
                        className="rounded-sm w-full border border-border-hi bg-ink-400 px-2.5 py-1.5 text-xs-plus text-txt-1 outline-none"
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
                </Surface>
              </li>
            );
          })}
        </ul>
      )}
    </Surface>
  );
}
