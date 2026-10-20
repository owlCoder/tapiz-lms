import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { Assistant } from "../../../Domain/models/Assistant";
import { Student } from "../../../Domain/models/Student";
import type { FacultyManager } from "../../../Domain/models/FacultyManager";
import type { SuperAdmin } from "../../../Domain/models/SuperAdmin";
import type { LoginCandidates } from "../../../Domain/dto/auth/LoginCandidates";
import type { ILoginCandidateRepository } from "../../../Domain/repositories/auth/ILoginCandidateRepository";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { getAppLogger } from "../../logging/appLogger";
import { assistants, facultyManagers, students, superAdmins } from "../../db/schema";

type UnionRow = {
  role: string;
  id: number;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  isActive: boolean | null;
  twoFactorEnabled: boolean | null;
  twoFactorMethod: string | null;
  totpSecret: string | null;
  totpRecoveryCodes: string | null;
  isApproved: boolean | null;
  createdAt: Date | null;
  facultyId: number | null;
};

export class LoginCandidateRepository implements ILoginCandidateRepository {
  constructor(private readonly db: Db) {}

  async findCandidatesByEmail(email: string): Promise<Result<LoginCandidates>> {
    try {
      // Query each role table in parallel. This preserves UNION ALL behavior (an email can
      // legitimately identify more than one role) without PostgreSQL casts or raw SQL.
      const [admins, managers, assistantRows, studentRows] = await Promise.all([
        this.db.select().from(superAdmins).where(eq(superAdmins.email, email)),
        this.db.select().from(facultyManagers).where(eq(facultyManagers.email, email)),
        this.db.select().from(assistants).where(eq(assistants.email, email)),
        this.db.select().from(students).where(eq(students.email, email)),
      ]);
      const rows: UnionRow[] = [
        ...admins.map((r) => ({ role: "super_admin", ...r, isApproved: null, facultyId: null })),
        ...managers.map((r) => ({ role: "faculty_manager", ...r, isApproved: null })),
        ...assistantRows.map((r) => ({ role: "assistant", ...r, isApproved: null, facultyId: null })),
        ...studentRows.map((r) => ({ role: "student", ...r, facultyId: null })),
      ].map((r) => ({
        role: r.role, id: r.id, email: r.email, passwordHash: r.passwordHash,
        firstName: r.firstName, lastName: r.lastName, isActive: r.isActive,
        twoFactorEnabled: r.twoFactorEnabled, twoFactorMethod: r.twoFactorMethod,
        totpSecret: r.totpSecret, totpRecoveryCodes: r.totpRecoveryCodes,
        isApproved: r.isApproved, createdAt: r.createdAt, facultyId: r.facultyId,
      }));

      const candidates: LoginCandidates = {
        superAdmin: null,
        facultyManager: null,
        assistant: null,
        student: null,
      };

      for (const row of rows) {
        switch (row.role) {
          case "super_admin":
            candidates.superAdmin = {
              id: row.id, email: row.email, passwordHash: row.passwordHash,
              firstName: row.firstName, lastName: row.lastName,
              isActive: row.isActive, twoFactorEnabled: row.twoFactorEnabled,
              twoFactorMethod: row.twoFactorMethod, totpSecret: row.totpSecret,
              totpRecoveryCodes: row.totpRecoveryCodes,
              lastLoginAt: null, createdAt: row.createdAt,
            } as SuperAdmin;
            break;
          case "faculty_manager":
            candidates.facultyManager = {
              id: row.id, email: row.email, passwordHash: row.passwordHash,
              firstName: row.firstName, lastName: row.lastName,
              isActive: row.isActive, twoFactorEnabled: row.twoFactorEnabled,
              twoFactorMethod: row.twoFactorMethod, totpSecret: row.totpSecret,
              totpRecoveryCodes: row.totpRecoveryCodes,
              lastLoginAt: null, createdAt: row.createdAt,
              facultyId: row.facultyId ?? 0,
            } as FacultyManager;
            break;
          case "assistant":
            candidates.assistant = Object.assign(new Assistant(), {
              id: row.id, email: row.email, passwordHash: row.passwordHash,
              firstName: row.firstName, lastName: row.lastName,
              isActive: row.isActive, twoFactorEnabled: row.twoFactorEnabled,
              twoFactorMethod: row.twoFactorMethod, totpSecret: row.totpSecret,
              totpRecoveryCodes: row.totpRecoveryCodes, createdAt: row.createdAt,
            });
            break;
          case "student":
            candidates.student = Object.assign(new Student(), {
              id: row.id, email: row.email, passwordHash: row.passwordHash,
              firstName: row.firstName, lastName: row.lastName,
              isActive: row.isActive, isApproved: row.isApproved,
              twoFactorEnabled: row.twoFactorEnabled, twoFactorMethod: row.twoFactorMethod,
              totpSecret: row.totpSecret, totpRecoveryCodes: row.totpRecoveryCodes,
              createdAt: row.createdAt,
            });
            break;
        }
      }

      return Ok(candidates);
    } catch (err) {
      getAppLogger().error("[LoginCandidateRepository.findCandidatesByEmail]", err);
      getAppLogger().error("[LoginCandidateRepository.findCandidatesByEmail]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
