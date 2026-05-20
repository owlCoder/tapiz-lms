import { useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { AbsencePanel } from "../../../features/attendance/components/qr/AbsencePanel";
import { UserMinus, Info } from "../../../shared/components/icons";
import type { Subject } from "../../../shared/models/Subject";

export default function AbsencesReportPage() {
  const { t } = useTranslation("calendar");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [subject, setSubject]     = useState<Subject | null>(null);

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          title={t("absences.title")}
          subtitle={t("absences.subtitle")}
          icon={<UserMinus size={22} className="text-primary-600 mt-0.5" />}
          action={
            <SubjectSelector
              value={subjectId}
              onChange={setSubjectId}
              onSubjectChange={setSubject}
              role="assistant"
              className="sm:w-90"
            />
          }
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Izveštaj prikazuje upisane studente koji nisu evidentirali prisustvo ni na jednom terminu
            (ili su ispod zadatog praga) — bez obzira da li je prisustvo evidentirano putem QR koda ili ručnog unosa.
            Koristite filtere za preciznije pretraživanje.
          </p>
        </div>

        {!subject ? (
          <EmptyState
            icon={<UserMinus size={28} />}
            message={t("absences.selectSubject")}
          />
        ) : (
          <AbsencePanel subject={subject} />
        )}
      </div>
    </Layout>
  );
}
