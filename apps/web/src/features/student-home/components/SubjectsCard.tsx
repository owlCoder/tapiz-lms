import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Button, ChevronDown, Table, UserPlus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SelfEnrollmentPanel } from "../../subjects";
import { useSubjectProgress } from "../hooks/useStudentHome";
import { Panel, PanelEmpty } from "./Panel";

interface SubjectRow {
  id: number;
  name: string;
  code: string;
  academicYear: string;
}

const number = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(2));

export function SubjectsCard({ subjects }: { subjects: SubjectRow[] }) {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();
  const progress = useSubjectProgress(subjects.map((subject) => subject.id));
  const [enrolling, setEnrolling] = useState(false);

  const cell = (label: string, content: ReactNode) => (
    <div role="cell" className="home-subject__cell">
      <span className="home-subject__label">{label}</span>
      {content}
    </div>
  );

  return (
    <Panel
      title={t("studentHome.subjects")}
      icon={<BookOpen size={17} />}
      action={
        <Button variant="secondary" size="sm" icon={<Table size={14} />} onClick={() => navigate("/dashboard/grades")}>
          {t("studentHome.allPoints")}
        </Button>
      }
    >
      {subjects.length === 0 ? (
        <PanelEmpty>{t("studentHome.subjectsEmpty")}</PanelEmpty>
      ) : (
        <div role="table" aria-label={t("studentHome.subjects")}>
          <div role="row" className="home-subject home-subject--head">
            {[t("studentHome.subject"), t("studentHome.points"), t("studentHome.attendance")].map((label) => (
              <div role="columnheader" key={label}>{label}</div>
            ))}
            <div role="columnheader"><span className="sr-only">{t("studentHome.open")}</span></div>
          </div>
          {subjects.map((subject) => {
            const entry = progress.get(subject.id);
            return (
              <div role="row" key={subject.id} className="home-subject">
                <div role="cell" className="min-w-0">
                  <span className="home-row__title">{subject.name}</span>
                  <span className="home-row__meta">{subject.code} · {subject.academicYear}</span>
                </div>
                {cell(
                  t("studentHome.points"),
                  entry?.points ? (
                    <span className="flex items-center gap-3">
                      <span className="home-bar" aria-hidden="true">
                        <span style={{ width: `${Math.min(100, (entry.points.earned / entry.points.max) * 100)}%` }} />
                      </span>
                      <span className="home-figure">{number(entry.points.earned)}/{number(entry.points.max)}</span>
                    </span>
                  ) : (
                    <span className="text-sm text-txt-3">{t(entry?.hasSheet ? "studentHome.seePoints" : "studentHome.noPoints")}</span>
                  ),
                )}
                {cell(
                  t("studentHome.attendance"),
                  <span className="home-figure">
                    {entry?.attendance && entry.attendance.total > 0 ? `${entry.attendance.attended} / ${entry.attendance.total}` : "–"}
                  </span>,
                )}
                <div role="cell" className="home-subject__open">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<ArrowRight size={14} />}
                    aria-label={`${t("studentHome.open")}: ${subject.name}`}
                    onClick={() => navigate(`/dashboard?subjectId=${subject.id}`)}
                  >
                    {t("studentHome.open")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button type="button" className="home-enroll" aria-expanded={enrolling} onClick={() => setEnrolling((value) => !value)}>
        <UserPlus size={16} aria-hidden />
        {t("student.sections.enrollment")}
        <ChevronDown size={16} aria-hidden className={enrolling ? "rotate-180" : ""} />
      </button>
      {enrolling && (
        <div className="pt-3">
          <SelfEnrollmentPanel />
        </div>
      )}
    </Panel>
  );
}
