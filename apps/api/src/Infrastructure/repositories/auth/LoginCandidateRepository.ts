import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { assistants, facultyManagers, students, superAdmins } from "../../db/schema";
import { Assistant } from "../../../Domain/models/Assistant";
import { Student } from "../../../Domain/models/Student";
import type { FacultyManager } from "../../../Domain/models/FacultyManager";
import type { SuperAdmin } from "../../../Domain/models/SuperAdmin";
import type { LoginCandidates } from "../../../Application/services/auth/login/strategies/types";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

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

export class LoginCandidateRepository {
  constructor(private readonly db: Db) {}

  async findCandidatesByEmail(email: string): Promise<Result<LoginCandidates>> {
    try {
      const result = await this.db.execute<UnionRow>(sql`
        SELECT
          'super_admin'                          AS role,
          ${superAdmins.id}                      AS id,
          ${superAdmins.email}                   AS email,
          ${superAdmins.passwordHash}            AS "passwordHash",
          ${superAdmins.firstName}               AS "firstName",
          ${superAdmins.lastName}                AS "lastName",
          ${superAdmins.isActive}                AS "isActive",
          ${superAdmins.twoFactorEnabled}        AS "twoFactorEnabled",
          ${superAdmins.twoFactorMethod}         AS "twoFactorMethod",
          ${superAdmins.totpSecret}              AS "totpSecret",
          ${superAdmins.totpRecoveryCodes}       AS "totpRecoveryCodes",
          NULL::boolean                          AS "isApproved",
          ${superAdmins.createdAt}               AS "createdAt",
          NULL::int                              AS "facultyId"
        FROM ${superAdmins}
        WHERE ${superAdmins.email} = ${email}

        UNION ALL

        SELECT
          'faculty_manager',
          ${facultyManagers.id},
          ${facultyManagers.email},
          ${facultyManagers.passwordHash},
          ${facultyManagers.firstName},
          ${facultyManagers.lastName},
          ${facultyManagers.isActive},
          ${facultyManagers.twoFactorEnabled},
          ${facultyManagers.twoFactorMethod},
          ${facultyManagers.totpSecret},
          ${facultyManagers.totpRecoveryCodes},
          NULL::boolean,
          ${facultyManagers.createdAt},
          ${facultyManagers.facultyId}
        FROM ${facultyManagers}
        WHERE ${facultyManagers.email} = ${email}

        UNION ALL

        SELECT
          'assistant',
          ${assistants.id},
          ${assistants.email},
          ${assistants.passwordHash},
          ${assistants.firstName},
          ${assistants.lastName},
          ${assistants.isActive},
          ${assistants.twoFactorEnabled},
          ${assistants.twoFactorMethod},
          ${assistants.totpSecret},
          ${assistants.totpRecoveryCodes},
          NULL::boolean,
          ${assistants.createdAt},
          NULL::int
        FROM ${assistants}
        WHERE ${assistants.email} = ${email}

        UNION ALL

        SELECT
          'student',
          ${students.id},
          ${students.email},
          ${students.passwordHash},
          ${students.firstName},
          ${students.lastName},
          ${students.isActive},
          ${students.twoFactorEnabled},
          ${students.twoFactorMethod},
          ${students.totpSecret},
          ${students.totpRecoveryCodes},
          ${students.isApproved},
          ${students.createdAt},
          NULL::int
        FROM ${students}
        WHERE ${students.email} = ${email}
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
    } catch {
      return Err("Greška pri pretrazi korisnika", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
