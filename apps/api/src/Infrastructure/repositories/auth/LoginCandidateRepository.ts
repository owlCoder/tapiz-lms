import { sql } from "drizzle-orm";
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
      // Single UNION ALL query across all 4 user tables.
      // Column names are hardcoded sql.raw() identifiers — only email is a user parameter.
      // assistants/students use camelCase columns; super_admins/faculty_managers use snake_case.
      const result = await this.db.execute<UnionRow>(sql`
        SELECT ${sql.raw("'super_admin'")} AS role, id, email,
          ${sql.raw('password_hash')} AS "passwordHash",
          ${sql.raw('first_name')}    AS "firstName",
          ${sql.raw('last_name')}     AS "lastName",
          ${sql.raw('is_active')}     AS "isActive",
          ${sql.raw('two_factor_enabled')} AS "twoFactorEnabled",
          ${sql.raw('two_factor_method')}  AS "twoFactorMethod",
          ${sql.raw('totp_secret')}        AS "totpSecret",
          ${sql.raw('totp_recovery_codes')} AS "totpRecoveryCodes",
          NULL::boolean AS "isApproved",
          ${sql.raw('created_at')} AS "createdAt",
          NULL::int AS "facultyId"
        FROM ${sql.raw('super_admins')} WHERE email = ${email}

        UNION ALL

        SELECT ${sql.raw("'faculty_manager'")}, id, email,
          ${sql.raw('password_hash')}, ${sql.raw('first_name')}, ${sql.raw('last_name')},
          ${sql.raw('is_active')}, ${sql.raw('two_factor_enabled')},
          ${sql.raw('two_factor_method')}, ${sql.raw('totp_secret')},
          ${sql.raw('totp_recovery_codes')},
          NULL::boolean, ${sql.raw('created_at')}, ${sql.raw('faculty_id')}
        FROM ${sql.raw('faculty_managers')} WHERE email = ${email}

        UNION ALL

        SELECT ${sql.raw("'assistant'")}, id, email,
          ${sql.raw('"passwordHash"')}, ${sql.raw('"firstName"')}, ${sql.raw('"lastName"')},
          ${sql.raw('"isActive"')}, ${sql.raw('"twoFactorEnabled"')},
          ${sql.raw('"twoFactorMethod"')}, ${sql.raw('"totpSecret"')},
          ${sql.raw('"totpRecoveryCodes"')},
          NULL::boolean, ${sql.raw('"createdAt"')}, NULL::int
        FROM ${sql.raw('assistants')} WHERE email = ${email}

        UNION ALL

        SELECT ${sql.raw("'student'")}, id, email,
          ${sql.raw('"passwordHash"')}, ${sql.raw('"firstName"')}, ${sql.raw('"lastName"')},
          ${sql.raw('"isActive"')}, ${sql.raw('"twoFactorEnabled"')},
          ${sql.raw('"twoFactorMethod"')}, ${sql.raw('"totpSecret"')},
          ${sql.raw('"totpRecoveryCodes"')},
          ${sql.raw('"isApproved"')}, ${sql.raw('"createdAt"')}, NULL::int
        FROM ${sql.raw('students')} WHERE email = ${email}
      `);
      const rows = result.rows as UnionRow[];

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
