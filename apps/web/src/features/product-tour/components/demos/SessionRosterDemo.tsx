import { useMemo, useState } from "react";
import { Button, Check, Surface, Users, X, Square, CheckSquare } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockSessionRoster } from "../../models/mockSessionRoster";

export function SessionRosterDemo() {
  const { t } = useNamespace("productTour");
  const [roster, setRoster] = useState(buildMockSessionRoster);

  const presentCount = useMemo(() => roster.filter((student) => student.present).length, [roster]);
  const pct = Math.round((presentCount / roster.length) * 100);

  const toggle = (id: number) =>
    setRoster((prev) => prev.map((student) => (student.id === id ? { ...student, present: !student.present } : student)));

  return (
    <div className="flex flex-col gap-4">
      <Surface radius="lg" padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
            <Users size={18} />
          </span>
          <div>
            <p className="text-sm font-semibold text-txt-1">{t("demoLabels.rosterTitle")}</p>
            <p className="text-xs text-txt-3">{t("demoLabels.rosterPresent", { present: presentCount, total: roster.length, pct })}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button icon={<CheckSquare size={14} />} size="sm" variant="secondary" onClick={() => setRoster((prev) => prev.map((s) => ({ ...s, present: true })))}>
            {t("demoLabels.markAllPresent")}
          </Button>
          <Button icon={<Square size={14} />} size="sm" variant="secondary" onClick={() => setRoster((prev) => prev.map((s) => ({ ...s, present: false })))}>
            {t("demoLabels.clearAll")}
          </Button>
        </div>
      </Surface>

      <ul className="flex list-none flex-col gap-2 p-0">
        {roster.map((student) => (
          <li key={student.id}>
            <button
              type="button"
              onClick={() => toggle(student.id)}
              aria-pressed={student.present}
              className="flex w-full items-center gap-3 rounded-xl border border-border/50 bg-ink-200/80 p-3 text-left transition-colors hover:bg-ink-100/40"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  student.present
                    ? "border-good/40 bg-good/12 text-good"
                    : "border-border/60 bg-ink-300/35 text-txt-4"
                }`}
              >
                {student.present ? <Check size={15} /> : <X size={15} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-txt-1">
                  {student.firstName} {student.lastName}
                </span>
                <span className="block text-xs text-txt-4">
                  {student.smer} {student.indexNumber}/{student.enrollmentYear}
                </span>
              </span>
              <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${
                student.present ? "bg-good/10 text-good" : "bg-ink-300/40 text-txt-4"
              }`}>
                {student.present ? t("demoLabels.present") : t("demoLabels.absent")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
