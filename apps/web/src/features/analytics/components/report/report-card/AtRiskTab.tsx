import { Alert, Check, Info } from "../../../../../shared/components/icons";
import type { SessionType } from "../../../../../constants/SessionTypes";
import { useNamespace } from "../../../../../i18n/useNamespace";
import type { AtRiskStudent } from "./types";

interface AtRiskTabProps {
  scopedAtRisk: AtRiskStudent[];
  activeSessionType: SessionType | null;
}

export function AtRiskTab({ scopedAtRisk, activeSessionType }: AtRiskTabProps) {
  const { t } = useNamespace("analytics");

  if (scopedAtRisk.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-primary-100 px-4 py-3 text-sm text-primary-700">
        <Check size={16} />
        {activeSessionType
          ? t("reportCard.allOkType", { type: activeSessionType })
          : t("reportCard.allOkAll")}
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wider text-gray-500 uppercase">
        {t("reportCard.atRiskTitle")}
        {activeSessionType && (
          <span className="ml-1 text-gray-400 normal-case font-normal">
            {t("reportCard.scopedNote", { type: activeSessionType })}
          </span>
        )}
      </p>
      <div className="overflow-hidden rounded-xl border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="px-4 py-2.5 text-left text-xs font-semibold tracking-wider text-gray-400 uppercase">
                {t("reportCard.colStudent")}
              </th>
              <th className="px-3 py-2.5 text-center text-xs font-semibold tracking-wider text-gray-400 uppercase">
                {t("reportCard.colAttendance")}
              </th>
              <th className="px-3 py-2.5 text-center text-xs font-semibold tracking-wider text-gray-400 uppercase">
                {t("reportCard.colStatus")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-50">
            {scopedAtRisk.map((student) => {
              const exceeded = student.remainingAllowed < 0;
              const remaining = Math.max(0, student.remainingAllowed);

              return (
                <tr key={student.studentId} className="hover:bg-gray-50/70">
                  <td className="px-4 py-2.5">
                    <p className="text-sm font-medium text-gray-900">
                      {student.lastName} {student.firstName}
                    </p>
                    <p className="font-mono text-xs text-gray-400">
                      {student.smer} {student.indexNumber}/{student.enrollmentYear}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="text-sm font-semibold text-gray-700">
                      {student.attended}/{student.totalSessions}
                    </span>
                    <p className="text-xs text-gray-400">{student.attendancePct}%</p>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    {exceeded ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
                        <Info size={10} />
                        {t("reportCard.exceeded")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600">
                        <Alert size={10} />
                        {t("reportCard.remaining", { count: remaining })}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
