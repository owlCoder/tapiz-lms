import { CheckCircle, FormError, Spinner, WarningTriangle } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { NewYearState, NewYearStep } from "../hooks/useCreateNewYear";

const STEPS: NewYearStep[] = ["subject", "students", "points"];

/** How far the new year got, and what ended up in it. */
export function NewYearResult({ state, studentCount }: { state: NewYearState; studentCount: number }) {
  const { t } = useNamespace("subjects");
  const steps = studentCount > 0 ? STEPS : STEPS.slice(0, 1);
  const reached = steps.indexOf(state.step);

  return (
    <div className="space-y-4" aria-live="polite">
      <ul className="overflow-hidden rounded-xl border border-border">
        {steps.map((step, index) => {
          const done = state.status === "done" || index < reached;
          const current = !done && index === reached;
          return (
            <li key={step} className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0">
              <span className="grid size-5 shrink-0 place-items-center">
                {done && <CheckCircle size={18} className="text-(--tapiz-accent-text)" />}
                {current && state.status === "running" && <Spinner size="w-4 h-4" />}
                {current && state.status === "failed" && <WarningTriangle size={18} className="text-warn" />}
              </span>
              <span className={`text-sm font-semibold ${done || current ? "text-txt-1" : "text-txt-3"}`}>{t(`newYear.steps.${step}`)}</span>
            </li>
          );
        })}
      </ul>
      {state.status === "done" && (
        <p className="text-sm text-txt-2">{t("newYear.done", { year: state.subject?.academicYear, students: studentCount, points: state.transferred })}</p>
      )}
      {state.status === "failed" && (
        <>
          <FormError message={state.error || t("newYear.failed")} />
          <p className="text-sm text-txt-2">{t(state.subject ? "newYear.retryHint" : "newYear.retryNothingHint")}</p>
        </>
      )}
    </div>
  );
}
