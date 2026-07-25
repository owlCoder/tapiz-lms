import { useState } from "react";
import { ChevronDown, Table } from "@tapizlabs/ui";
import { ScoreBar } from "../../../grades/components/ScoreBar";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockGradedSubjects } from "../../models/mockStudentGrades";

export function StudentGradesDemo() {
  const { t } = useNamespace("productTour");
  const [subjects] = useState(() => buildMockGradedSubjects(t));
  const [openId, setOpenId] = useState<string | null>(subjects[0].id);

  return (
    <div className="flex flex-col gap-3">
      {subjects.map((subject) => {
        const open = subject.id === openId;
        const total = subject.entries.reduce((sum, entry) => sum + entry.value, 0);
        const max = subject.entries.reduce((sum, entry) => sum + entry.maxPoints, 0);

        return (
          <section key={subject.id} className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : subject.id)}
              className="group flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-ink-100/35 sm:p-5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
                <Table size={18} />
              </span>
              <span className="min-w-0">
                <span className="inline-flex rounded-md bg-primary-300/10 px-2 py-0.5 text-2xs font-semibold text-primary-300">
                  {subject.code}
                </span>
                <span className="mt-1 block truncate text-base font-semibold text-txt-1">{subject.name}</span>
              </span>
              <span className="ml-auto inline-flex shrink-0 items-center justify-center rounded-full border border-border/60 bg-ink-300/35 px-2.5 py-1 text-xs font-semibold text-txt-3">
                {total} / {max}
              </span>
              <ChevronDown size={16} className={`shrink-0 text-txt-4 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
            </button>

            <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <div className="overflow-hidden">
                <div className="grid gap-3 border-t border-border/50 p-4 sm:grid-cols-2 sm:p-5">
                  {subject.entries.map((entry) => (
                    <div key={entry.id} className="rounded-xl border border-border/50 bg-ink-100/50 p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium text-txt-2">{entry.name}</span>
                        <span className="shrink-0 text-sm font-semibold text-txt-1">
                          {entry.value}
                          <span className="text-txt-4"> / {entry.maxPoints}</span>
                        </span>
                      </div>
                      <ScoreBar value={entry.value} max={entry.maxPoints} passThreshold={entry.passThreshold} />
                      {entry.passThreshold != null && (
                        <p className="mt-1.5 text-2xs text-txt-4">
                          {/* `count` drives i18next's plural selection; `points` stays for interpolation. */}
                          {t("demoLabels.passThreshold", { points: entry.passThreshold, count: entry.passThreshold })}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
