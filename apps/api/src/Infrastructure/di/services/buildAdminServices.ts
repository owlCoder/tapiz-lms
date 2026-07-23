import { ReportBaseService } from "../../../Application/services/report/ReportBaseService";
import { MaintenanceService } from "../../../Application/services/maintenance/MaintenanceService";
import { InstitutionService } from "../../../Application/services/institution/InstitutionService";
import { AdminService } from "../../../Application/services/admin/AdminService";
import { DepartmentQuotaService } from "../../../Application/services/admin/DepartmentQuotaService";
import { FacultyManagerService } from "../../../Application/services/facultyManager/FacultyManagerService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildAdminServices(
  r: AppRepositories,
  logger: ILogger,
): Pick<
  AppServices,
  "reportService" | "maintenanceService" | "institutionService" | "adminService" | "fmService" | "departmentQuotaService"
> {
  const reportService = new ReportBaseService(r.subjectAssistantRepo, r.attendanceQueryRepo, logger);
  const maintenanceService = new MaintenanceService();
  const institutionService = new InstitutionService(r.universityRepo, r.facultyRepo, r.departmentRepo, r.chairRepo);
  const adminService = new AdminService(r.facultyManagerRepo, r.assistantRepo, r.studentRepo, r.facultyRepo);
  const fmService = new FacultyManagerService(
    r.facultyManagerRepo,
    r.assistantRepo,
    r.studentRepo,
    r.departmentRepo,
    r.chairRepo,
    r.facultyRepo,
    r.studyProgramRepo,
    r.subjectAssistantRepo,
    r.subjectBaseRepo,
  );
  const departmentQuotaService = new DepartmentQuotaService(r.departmentQuotaRepo, r.departmentRepo, r.licenseRepo, r.planDefinitionRepo, r.studentRepo);

  return { reportService, maintenanceService, institutionService, adminService, fmService, departmentQuotaService };
}
