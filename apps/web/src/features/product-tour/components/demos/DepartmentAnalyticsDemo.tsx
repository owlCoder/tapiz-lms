import { useState } from "react";
import { SegmentedTabs, Surface } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockDepartments } from "../../models/mockDepartments";
import { Briefcase } from "@tapizlabs/ui";

export function DepartmentAnalyticsDemo() {
  const { t } = useNamespace("productTour");
  const [departments] = useState(() => buildMockDepartments(t));
  const [activeId, setActiveId] = useState(departments[0].id);

  const active = departments.find((dept) => dept.id === activeId) ?? departments[0];
  const maxStudents = Math.max(...departments.map((dept) => dept.students));

  return (
    <div className="lp-tour-analytics">
      <SegmentedTabs
        items={departments.map((dept) => ({ id: dept.id, label: dept.name, icon: <Briefcase size={14} /> }))}
        activeId={activeId}
        onChange={setActiveId}
      />

      <div className="lp-tour-analytics-kpis">
        <Surface radius="lg" padding="md" className="lp-tour-kpi">
          <span>{t("roles.facultyManager.demo.assistants")}</span>
          <strong>{active.assistants}</strong>
        </Surface>
        <Surface radius="lg" padding="md" className="lp-tour-kpi">
          <span>{t("roles.facultyManager.demo.subjects")}</span>
          <strong>{active.subjects}</strong>
        </Surface>
        <Surface radius="lg" padding="md" className="lp-tour-kpi">
          <span>{t("roles.facultyManager.demo.students")}</span>
          <strong>{active.students}</strong>
        </Surface>
        <Surface radius="lg" padding="md" className="lp-tour-kpi">
          <span>{t("roles.facultyManager.demo.attendance")}</span>
          <strong>{active.attendanceAvg}%</strong>
        </Surface>
      </div>

      <Surface radius="lg" padding="md" className="lp-tour-analytics-chart">
        <p>{t("roles.facultyManager.demo.chartLabel")}</p>
        <div className="lp-tour-bars">
          {departments.map((dept) => (
            <button
              key={dept.id}
              type="button"
              className={`lp-tour-bar${dept.id === activeId ? " is-active" : ""}`}
              onClick={() => setActiveId(dept.id)}
            >
              <span className="lp-tour-bar-track">
                <span className="lp-tour-bar-fill" style={{ height: `${(dept.students / maxStudents) * 100}%` }} />
              </span>
              <span className="lp-tour-bar-label">{dept.name}</span>
            </button>
          ))}
        </div>
      </Surface>
    </div>
  );
}
