import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Layers, UserCheck, Users } from "@tapizlabs/ui";
import { facultyManagerRoutes } from "../../app/routing/routeCatalog";
import { ActivityTimelinePanel } from "../../features/activityLog";
import { useAuth } from "../../features/auth";
import { FacultyColumns, FacultyHealthBand, facultyManagerService } from "../../features/facultyManager";
import { DayTitle } from "../../shared/components/ui/days/DayTitle";
import { FigureLink } from "../../shared/components/ui/FigureLink";
import { latinToCyrillic } from "../../utils/latinToCyrillic";

export default function FMDashboardPage() {
  const { t, i18n } = useTranslation("dashboard");
  const { user } = useAuth();
  const [now] = useState(() => new Date());
  const { data: assistants } = useQuery({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data as unknown[]),
  });
  const { data: students } = useQuery({
    queryKey: ["fm", "students"],
    queryFn: () => facultyManagerService.getStudents().then((r) => r.data as unknown[]),
  });
  const { data: pending } = useQuery({
    queryKey: ["fm", "students", "pending"],
    queryFn: () => facultyManagerService.getPendingStudents().then((r) => r.data as unknown[]),
  });
  const { data: departments } = useQuery({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data as unknown[]),
  });

  const faculty = user?.facultyName ?? user?.facultyShortName;
  const waiting = pending?.length ?? 0;

  return (
    <div className="flex flex-col gap-3 pb-6">
      <DayTitle
        now={now}
        firstName={user?.firstName ?? t("greetings.managerFallback")}
        detail={faculty && i18n.language === "sr-Cyrl" ? latinToCyrillic(faculty) : faculty ?? undefined}
      >
        {null}
      </DayTitle>
      <div data-help="numbers" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FigureLink to={facultyManagerRoutes.students} label={t("fm.modules.students")} value={students?.length ?? "-"} icon={<UserCheck size={16} />}
          hint={waiting > 0 ? t("fm.overview.pending", { total: waiting }) : t("fm.modules.studentsDesc")} attention={waiting > 0} />
        <FigureLink to={facultyManagerRoutes.assistants} label={t("fm.modules.assistants")} value={assistants?.length ?? "-"} icon={<Users size={16} />} hint={t("fm.modules.assistantsDesc")} />
        <FigureLink to={facultyManagerRoutes.departments} label={t("fm.modules.departments")} value={departments?.length ?? "-"} icon={<Layers size={16} />} hint={t("fm.modules.departmentsDesc")} />
      </div>
      <FacultyHealthBand />
      <FacultyColumns>
        <ActivityTimelinePanel mode="faculty" />
      </FacultyColumns>
    </div>
  );
}
