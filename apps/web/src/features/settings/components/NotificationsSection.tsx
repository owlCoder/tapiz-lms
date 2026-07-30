// Settings section for the automatic emails a user receives.
//
// Two audiences share this section because they share the digest, but they do not share a preference
// set: an assistant also has a per-session summary, a student has no per-session mail at all, and the
// two are served by different endpoints under different bearer roles. Managers and admins have no
// preferences endpoint (both contracts are role-scoped), so `SettingsPage` keeps the tab hidden for
// them rather than this component rendering an empty panel or provoking a 403.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { Button, Calendar, Mail, RefreshCw, Select, Switch, WarningTriangle } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
// `DIGEST_CADENCES` comes from the SDK rather than being restated here: it is the same list the
// API validates against, so a fourth cadence added server-side surfaces in this dropdown by
// rebuilding the SDK instead of by someone remembering to edit a parallel array.
import { authService, DIGEST_CADENCES, type DigestCadence } from "@tapizlabs/sdk/auth";
import { useAuth } from "../../auth";
import { SettingsPageSection } from "./shared/SettingsPageSection";

interface AssistantPreferences {
  sessionSummaryEmailEnabled: boolean;
  digestCadence: DigestCadence;
}

interface StudentPreferences {
  digestCadence: DigestCadence;
}

const ASSISTANT_KEY = ["auth", "assistant-email-preferences"];
const STUDENT_KEY = ["auth", "student-email-preferences"];

export function NotificationsSection() {
  const { t } = useNamespace("settings");
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";

  return isAssistant ? <AssistantNotifications t={t} /> : <StudentNotifications t={t} />;
}

type Translate = ReturnType<typeof useNamespace>["t"];

/** The cadence dropdown, shared by both audiences so the wording and ordering cannot drift apart. */
function CadenceRow({
  value,
  disabled,
  onChange,
  t,
}: {
  value: DigestCadence;
  disabled: boolean;
  onChange: (next: DigestCadence) => void;
  t: Translate;
}) {
  return (
    <div className="flex min-h-20 items-start gap-3 px-4 py-4 transition-colors duration-150 hover:bg-ink-100/70 motion-reduce:transition-none">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300">
        <Calendar size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <label className="block text-sm font-semibold text-txt-1" htmlFor="digest-cadence">
          {t("notifications.digest.label")}
        </label>
        <p className="mt-1 text-xs-plus leading-relaxed text-txt-3">
          {t(`notifications.digest.hint.${value}`)}
        </p>
        <Select
          id="digest-cadence"
          className="mt-3 w-full sm:max-w-64"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value as DigestCadence)}
        >
          {DIGEST_CADENCES.map((cadence) => (
            <option key={cadence} value={cadence}>
              {t(`notifications.digest.option.${cadence}`)}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

function SectionShell({
  t,
  isLoading,
  isError,
  refetch,
  mutationFailed,
  rowCount,
  children,
}: {
  t: Translate;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  mutationFailed: boolean;
  rowCount: number;
  children: React.ReactNode;
}) {
  return (
    <div>
      <SettingsPageSection title={t("notifications.title")} description={t("notifications.description")}>
        {isLoading ? (
          <div className="space-y-2" aria-busy="true">
            {Array.from({ length: rowCount }, (_, index) => (
              <Skeleton key={index} className="h-18 w-full rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
            <WarningTriangle size={18} className="shrink-0 text-warn" />
            <p className="min-w-0 flex-1 text-xs-plus text-txt-3">{t("notifications.loadError")}</p>
            <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={refetch}>
              {t("notifications.retry")}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {mutationFailed ? (
              <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3" role="alert">
                <WarningTriangle size={17} className="shrink-0 text-warn" />
                <p className="text-xs-plus leading-relaxed text-txt-2">{t("notifications.updateError")}</p>
              </div>
            ) : null}
            <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border-hi bg-ink-000/55 shadow-sm">
              {children}
            </div>
          </div>
        )}
      </SettingsPageSection>
    </div>
  );
}

function AssistantNotifications({ t }: { t: Translate }) {
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery<AssistantPreferences>({
    queryKey: ASSISTANT_KEY,
    queryFn: () => authService.getAssistantEmailPreferences().then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (patch: Partial<AssistantPreferences>) => authService.updateAssistantEmailPreferences(patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: ASSISTANT_KEY });
      const previous = qc.getQueryData<AssistantPreferences>(ASSISTANT_KEY);
      qc.setQueryData<AssistantPreferences>(ASSISTANT_KEY, (p) => (p ? { ...p, ...patch } : p));
      return { previous };
    },
    onError: (_err, _patch, context) => {
      if (context?.previous) qc.setQueryData(ASSISTANT_KEY, context.previous);
    },
  });

  return (
    <SectionShell
      t={t}
      isLoading={isLoading}
      isError={isError}
      refetch={refetch}
      mutationFailed={mutation.isError}
      rowCount={2}
    >
      <div className="flex min-h-20 items-start gap-3 px-4 py-4 transition-colors duration-150 hover:bg-ink-100/70 motion-reduce:transition-none">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300">
          <Mail size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <Switch
            label={t("notifications.sessionSummary.label")}
            description={t("notifications.sessionSummary.description")}
            checked={data?.sessionSummaryEmailEnabled ?? false}
            disabled={mutation.isPending}
            onChange={(checked) => mutation.mutate({ sessionSummaryEmailEnabled: checked })}
          />
        </div>
      </div>
      <CadenceRow
        t={t}
        value={data?.digestCadence ?? "off"}
        disabled={mutation.isPending}
        // Only `digestCadence` is sent. The API still accepts the superseded
        // `weeklyDigestEmailEnabled` boolean and keeps the two in sync on its side, so writing it
        // from here as well would just be a second way to say the same thing, and a three-state
        // value cannot round-trip through a boolean without losing "daily".
        onChange={(digestCadence) => mutation.mutate({ digestCadence })}
      />
    </SectionShell>
  );
}

function StudentNotifications({ t }: { t: Translate }) {
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery<StudentPreferences>({
    queryKey: STUDENT_KEY,
    queryFn: () => authService.getStudentEmailPreferences().then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (patch: Partial<StudentPreferences>) => authService.updateStudentEmailPreferences(patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: STUDENT_KEY });
      const previous = qc.getQueryData<StudentPreferences>(STUDENT_KEY);
      qc.setQueryData<StudentPreferences>(STUDENT_KEY, (p) => (p ? { ...p, ...patch } : p));
      return { previous };
    },
    onError: (_err, _patch, context) => {
      if (context?.previous) qc.setQueryData(STUDENT_KEY, context.previous);
    },
  });

  return (
    <SectionShell
      t={t}
      isLoading={isLoading}
      isError={isError}
      refetch={refetch}
      mutationFailed={mutation.isError}
      rowCount={1}
    >
      <CadenceRow
        t={t}
        value={data?.digestCadence ?? "off"}
        disabled={mutation.isPending}
        onChange={(digestCadence) => mutation.mutate({ digestCadence })}
      />
    </SectionShell>
  );
}
