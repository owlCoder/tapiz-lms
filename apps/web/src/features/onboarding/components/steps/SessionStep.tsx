import { useState } from "react";
import { useTranslation } from "react-i18next";
import { sessionService } from "../../../../features/attendance/services/sessionService";
import { ChevronRight, Alert } from "../../../../shared/components/icons";

interface SessionStepProps {
  subjectId: number;
  subjectName: string;
  onNext: (sessionId: number) => void;
}

export function SessionStep({ subjectId, subjectName, onNext }: SessionStepProps) {
  const { t } = useTranslation("onboarding");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await sessionService.generate(subjectId, 1, "Računarske vežbe");
      onNext(res.data.sessionId);
    } catch (e: unknown) {
      const ax = e as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? t("session.errorDefault"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-amber-100 border border-amber-100 p-4">
        <p className="text-xs text-amber-800 leading-relaxed">
          {t("session.infoText", { name: subjectName })}
        </p>
      </div>

      <div className="rounded-xl border border-primary-100 divide-y divide-primary-50">
        {[
          { label: t("session.rowSubject"), value: subjectName },
          { label: t("session.rowCount"), value: "1" },
          { label: t("session.rowType"), value: t("session.rowTypeValue") },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between items-center px-4 py-3 border-b-0">
            <span className="text-xs text-gray-600">{label}</span>
            <span className="text-xs font-semibold text-gray-800">{value}</span>
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 flex gap-x-2"><Alert size={16} /> {error}</p>}

      <button
        onClick={handleCreate}
        disabled={loading}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            {t("session.creating")}
          </>
        ) : (
          <>{t("session.create")} <ChevronRight size={16} /></>
        )}
      </button>
    </div>
  );
}