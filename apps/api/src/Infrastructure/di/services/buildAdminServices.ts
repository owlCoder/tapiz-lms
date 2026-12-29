import { ReportBaseService } from "../../../Application/services/report/ReportBaseService";
import { InstitutionService } from "../../../Application/services/institution/InstitutionService";
import { AdminService } from "../../../Application/services/admin/AdminService";
import { DepartmentQuotaService } from "../../../Application/services/admin/DepartmentQuotaService";
import { StudentImportService } from "../../../Application/services/admin/student_import/StudentImportService";
import type { IEmailService } from "../../../Domain/ports/IEmailService";
import { FacultyManagerService } from "../../../Application/services/facultyManager/FacultyManagerService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

import { RefreshTokenService } from "../../../Application/services/auth/token/RefreshTokenService";

export function buildAdminServices(
  r: AppRepositories,
  logger: ILogger,
  emailService: IEmailService,
): Pick<
  AppServices,
  "reportService" | "institutionService" | "adminService" | "fmService" | "departmentQuotaService" | "studentImportService"
> {
  const reportService = new ReportBaseService(r.subjectAssistantRepo, r.attendanceQueryRepo, logger);
  const institutionService = new InstitutionService(r.universityRepo, r.facultyRepo, r.departmentRepo, r.chairRepo);
  const adminService = new AdminService(r.facultyManagerRepo, r.assistantRepo, r.studentRepo, r.facultyRepo, new RefreshTokenService(r.refreshTokenRepo));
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
  const departmentQuotaService = new DepartmentQuotaService(r.departmentQuotaRepo, r.departmentRepo, r.studentRepo);
  const studentImportService = new StudentImportService(r.studentRepo, emailService, r.facultyRepo, logger);

  return { reportService, institutionService, adminService, fmService, departmentQuotaService, studentImportService };
}
