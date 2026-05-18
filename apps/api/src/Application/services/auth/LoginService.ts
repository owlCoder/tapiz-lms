import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err, Ok } from "../../../shared/result";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { ILoginService } from "../../../Domain/services/auth/ILoginService";
import { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import { ITokenService } from "../../../Domain/services/auth/token/ITokenService";
import type { PlanService } from "../plan/PlanService";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { ISuperAdminRepository } from "../../../Domain/repositories/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/IFacultyManagerRepository";

import type { Assistant } from "../../../Domain/models/Assistant";
import type { PlanType } from "../../../Domain/types";

const JWT_SECRET = process.env.JWT_SECRET ?? "secret";

// Isti bcrypt delay kada korisnik ne postoji — sprečava timing napad koji otkriva validne emailove
const DUMMY_HASH = "$2b$12$invalidhashfortimingnoopXXXXXXXXXXXXXXXXXX";

export class LoginService implements ILoginService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenService: ITokenService,
    private readonly planService?: PlanService,
    private readonly universityRepo?: IUniversityRepository,
    private readonly facultyRepo?: IFacultyRepository,
    private readonly superAdminRepo?: ISuperAdminRepository,
    private readonly facultyManagerRepo?: IFacultyManagerRepository,
  ) {}

  private async buildAssistantToken(assistant: Assistant): Promise<string> {
    const effectivePlan: PlanType = this.planService
      ? await this.planService.resolveEffectivePlan(assistant)
      : "starter";

    let univShortName: string | null = null;
    let univName: string | null = null;
    if (assistant.universityId && this.universityRepo) {
      const r = await this.universityRepo.findById(assistant.universityId);
      if (r.ok) { univShortName = r.value?.shortName ?? null; univName = r.value?.name ?? null; }
    }
    let facShortName: string | null = null;
    let facName: string | null = null;
    if (assistant.facultyId && this.facultyRepo) {
      const r = await this.facultyRepo.findById(assistant.facultyId);
      if (r.ok) { facShortName = r.value?.shortName ?? null; facName = r.value?.name ?? null; }
    }

    return this.tokenService.generateToken(
      assistant.id, assistant.email, "assistant", assistant.firstName, assistant.lastName,
      effectivePlan,
      {
        universityId: assistant.universityId,
        universityShortName: univShortName,
        universityName: univName,
        facultyId: assistant.facultyId,
        facultyShortName: facShortName,
        facultyName: facName,
        departmentId: assistant.departmentId,
        chairId: assistant.chairId,
      },
    );
  }

  private buildAdminTempToken(id: number, role: "super_admin" | "faculty_manager"): string {
    return jwt.sign({ sub: id, role, temp: true }, JWT_SECRET, { expiresIn: "10m" });
  }

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    // Proveri super_admin
    if (this.superAdminRepo) {
      const saResult = await this.superAdminRepo.findByEmail(email);
      if (saResult.ok && saResult.value) {
        const sa = saResult.value;
        if (!sa.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
        const match = await bcrypt.compare(password, sa.passwordHash);
        if (match) {
          if (!sa.totpSecret) {
            const tempToken = this.buildAdminTempToken(sa.id, "super_admin");
            return Ok({ requiresTotpSetup: true, tempToken, role: "super_admin", email, firstName: sa.firstName, lastName: sa.lastName });
          }
          await this.superAdminRepo.updateLastLogin(sa.id, new Date());
          await this.twoFactorService.storeIdentity(email, { id: sa.id, role: "super_admin" as any });
          return Ok({ twoFactorRequired: true, twoFactorMethod: "totp", email });
        }
        return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
      }
    }

    // Proveri faculty_manager
    if (this.facultyManagerRepo) {
      const fmResult = await this.facultyManagerRepo.findByEmail(email);
      if (fmResult.ok && fmResult.value) {
        const fm = fmResult.value;
        if (!fm.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
        const match = await bcrypt.compare(password, fm.passwordHash);
        if (match) {
          if (!fm.totpSecret) {
            const tempToken = this.buildAdminTempToken(fm.id, "faculty_manager");
            return Ok({ requiresTotpSetup: true, tempToken, role: "faculty_manager", email, firstName: fm.firstName, lastName: fm.lastName });
          }
          await this.facultyManagerRepo.updateLastLogin(fm.id, new Date());
          await this.twoFactorService.storeIdentity(email, { id: fm.id, role: "faculty_manager" as any });
          return Ok({ twoFactorRequired: true, twoFactorMethod: "totp", email });
        }
        return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
      }
    }

    const [assistantResult, studentResult] = await Promise.all([
      this.assistantRepo.findByEmail(email),
      this.studentRepo.findByEmail(email),
    ]);
    if (!assistantResult.ok) return assistantResult;
    if (!studentResult.ok) return studentResult;

    const assistant = assistantResult.value;
    if (assistant) {
      if (!assistant.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const match = await bcrypt.compare(password, assistant.passwordHash);
      if (!match) return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);

      if (assistant.twoFactorEnabled) {
        const method = (assistant.twoFactorMethod as "email" | "totp") ?? "email";
        if (method === "email") {
          await this.twoFactorService.sendCode(email, { id: assistant.id, role: "assistant" });
        } else {
          await this.twoFactorService.storeIdentity(email, { id: assistant.id, role: "assistant" });
        }
        return Ok({ twoFactorRequired: true, twoFactorMethod: method, email });
      }

      await this.assistantRepo.updateLastLogin(assistant.id, new Date());
      const token = await this.buildAssistantToken(assistant);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }

    const student = studentResult.value;
    if (!student) {
      await bcrypt.compare(password, DUMMY_HASH);
      return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }
    if (!student.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const match = await bcrypt.compare(password, student.passwordHash);
    if (!match) return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);

    if (student.twoFactorEnabled) {
      const method = (student.twoFactorMethod as "email" | "totp") ?? "email";
      if (method === "email") {
        await this.twoFactorService.sendCode(email, { id: student.id, role: "student" });
      } else {
        await this.twoFactorService.storeIdentity(email, { id: student.id, role: "student" });
      }
      return Ok({ twoFactorRequired: true, twoFactorMethod: method, email });
    }

    let studUnivShortName: string | null = null;
    let studUnivName: string | null = null;
    let studFacShortName: string | null = null;
    let studFacName: string | null = null;
    if (student.universityId && this.universityRepo) {
      const r = await this.universityRepo.findById(student.universityId);
      if (r.ok) { studUnivShortName = r.value?.shortName ?? null; studUnivName = r.value?.name ?? null; }
    }
    if (student.facultyId && this.facultyRepo) {
      const r = await this.facultyRepo.findById(student.facultyId);
      if (r.ok) { studFacShortName = r.value?.shortName ?? null; studFacName = r.value?.name ?? null; }
    }
    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName, undefined, {
      universityId: student.universityId ?? null,
      universityShortName: studUnivShortName,
      universityName: studUnivName,
      facultyId: student.facultyId ?? null,
      facultyShortName: studFacShortName,
      facultyName: studFacName,
      departmentId: null,
      chairId: null,
    });
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, email: student.email, createdAt: student.createdAt });
  }

  async verify2FA(email: string, code: string): Promise<Result<LoginResult>> {
    const verifyResult = await this.twoFactorService.verifyCode(email, code);
    if (!verifyResult.ok) return verifyResult;

    const identity = verifyResult.value;

    if (identity?.role === "assistant") {
      const result = await this.assistantRepo.findById(identity.id);
      if (!result.ok) return result;
      const assistant = result.value;
      if (!assistant || !assistant.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      await this.assistantRepo.updateLastLogin(assistant.id, new Date());
      const token = await this.buildAssistantToken(assistant);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }

    if (identity?.role === "student") {
      const result = await this.studentRepo.findByIdFull(identity.id);
      if (!result.ok) return result;
      const student = result.value;
      if (!student || !student.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      let sv2UnivShortName: string | null = null;
      let sv2UnivName: string | null = null;
      let sv2FacShortName: string | null = null;
      let sv2FacName: string | null = null;
      if (student.universityId && this.universityRepo) {
        const r = await this.universityRepo.findById(student.universityId);
        if (r.ok) { sv2UnivShortName = r.value?.shortName ?? null; sv2UnivName = r.value?.name ?? null; }
      }
      if (student.facultyId && this.facultyRepo) {
        const r = await this.facultyRepo.findById(student.facultyId);
        if (r.ok) { sv2FacShortName = r.value?.shortName ?? null; sv2FacName = r.value?.name ?? null; }
      }
      const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName, undefined, {
        universityId: student.universityId ?? null,
        universityShortName: sv2UnivShortName,
        universityName: sv2UnivName,
        facultyId: student.facultyId ?? null,
        facultyShortName: sv2FacShortName,
        facultyName: sv2FacName,
        departmentId: null,
        chairId: null,
      });
      return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, email: student.email, createdAt: student.createdAt });
    }

    if (identity?.role === "super_admin" && this.superAdminRepo) {
      const result = await this.superAdminRepo.findById(identity.id);
      if (!result.ok) return result;
      const sa = result.value;
      if (!sa || !sa.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const token = this.tokenService.generateToken(sa.id, sa.email, "assistant", sa.firstName, sa.lastName, "institution", {
        universityId: null, universityShortName: null, universityName: null, facultyId: null, facultyShortName: null, facultyName: null, departmentId: null, chairId: null,
      });
      // Rebuild sa super_admin role — TokenService prihvata samo assistant/student, overridujemo direktno
      const saToken = jwt.sign(
        { sub: sa.id, email: sa.email, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName, plan: "institution", universityId: null, universityShortName: null, universityName: null, facultyId: null, facultyShortName: null, facultyName: null, departmentId: null, chairId: null },
        JWT_SECRET,
        { expiresIn: "8h" },
      );
      void token;
      return Ok({ token: saToken, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName });
    }

    if (identity?.role === "faculty_manager" && this.facultyManagerRepo) {
      const result = await this.facultyManagerRepo.findById(identity.id);
      if (!result.ok) return result;
      const fm = result.value;
      if (!fm || !fm.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      let facShortName: string | null = null;
      let facName: string | null = null;
      let univId: number | null = null;
      let univShortName: string | null = null;
      let univName: string | null = null;
      let fmPlan: string = "starter";
      if (this.facultyRepo) {
        const fac = await this.facultyRepo.findById(fm.facultyId);
        if (fac.ok) {
          facShortName = fac.value?.shortName ?? null;
          facName = fac.value?.name ?? null;
          univId = fac.value?.universityId ?? null;
          if (fac.value?.licenseActive && (!fac.value.licenseExpiresAt || fac.value.licenseExpiresAt > new Date())) {
            fmPlan = fac.value.plan ?? "starter";
          }
        }
        if (univId && this.universityRepo) {
          const univ = await this.universityRepo.findById(univId);
          if (univ.ok) {
            univShortName = univ.value?.shortName ?? null;
            univName = univ.value?.name ?? null;
            if (!fmPlan || fmPlan === "starter") {
              if (univ.value?.licenseActive && (!univ.value.licenseExpiresAt || univ.value.licenseExpiresAt > new Date())) {
                fmPlan = univ.value.plan ?? "starter";
              }
            }
          }
        }
      }
      const fmToken = jwt.sign(
        { sub: fm.id, email: fm.email, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName, plan: fmPlan, universityId: univId, universityShortName: univShortName, universityName: univName, facultyId: fm.facultyId, facultyShortName: facShortName, facultyName: facName, departmentId: null, chairId: null },
        JWT_SECRET,
        { expiresIn: "8h" },
      );
      return Ok({ token: fmToken, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName });
    }

    return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
  }

  async refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> {
    if (role === "assistant") {
      const result = await this.assistantRepo.findById(userId);
      if (!result.ok) return result;
      const assistant = result.value;
      if (!assistant || !assistant.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const token = await this.buildAssistantToken(assistant);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }
    const result = await this.studentRepo.findByIdFull(userId);
    if (!result.ok) return result;
    const student = result.value;
    if (!student || !student.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }
}
