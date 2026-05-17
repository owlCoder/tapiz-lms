import bcrypt from "bcryptjs";
import { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err, Ok } from "../../../shared/result";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { ILoginService } from "../../../Domain/services/auth/ILoginService";
import { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import { ITokenService } from "../../../Domain/services/auth/token/ITokenService";
import type { PlanService } from "../plan/PlanService";
import type { UniversityRepository } from "../../../Infrastructure/repositories/institution/UniversityRepository";
import type { FacultyRepository } from "../../../Infrastructure/repositories/institution/FacultyRepository";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { PlanType } from "../../../Domain/types";

const DUMMY_HASH = "$2b$12$invalidhashfortimingnoopXXXXXXXXXXXXXXXXXX";

export class LoginService implements ILoginService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenService: ITokenService,
    private readonly planService?: PlanService,
    private readonly universityRepo?: UniversityRepository,
    private readonly facultyRepo?: FacultyRepository,
  ) {}

  private async buildAssistantToken(assistant: Assistant): Promise<string> {
    const effectivePlan: PlanType = this.planService
      ? await this.planService.resolveEffectivePlan(assistant)
      : (assistant.plan ?? "pro");

    let univShortName: string | null = null;
    if (assistant.universityId && this.universityRepo) {
      const r = await this.universityRepo.findById(assistant.universityId);
      if (r.ok) univShortName = r.value?.shortName ?? null;
    }
    let facShortName: string | null = null;
    if (assistant.facultyId && this.facultyRepo) {
      const r = await this.facultyRepo.findById(assistant.facultyId);
      if (r.ok) facShortName = r.value?.shortName ?? null;
    }

    return this.tokenService.generateToken(
      assistant.id, assistant.email, "assistant", assistant.firstName, assistant.lastName,
      effectivePlan,
      {
        universityId: assistant.universityId,
        universityShortName: univShortName,
        facultyId: assistant.facultyId,
        facultyShortName: facShortName,
        departmentId: assistant.departmentId,
        chairId: assistant.chairId,
      },
    );
  }

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    const [assistantResult, studentResult] = await Promise.all([
      this.assistantRepo.findByEmail(email),
      this.studentRepo.findByEmail(email),
    ]);
    if (!assistantResult.ok) return assistantResult;
    if (!studentResult.ok) return studentResult;

    const assistant = assistantResult.value;
    if (assistant && assistant.isActive) {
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
    if (!student || !student.isActive) {
      await bcrypt.compare(password, DUMMY_HASH);
      return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }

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

    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName);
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
      const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName);
      return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, email: student.email, createdAt: student.createdAt });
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
