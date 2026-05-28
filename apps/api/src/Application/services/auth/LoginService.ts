import bcrypt from "bcryptjs";
import type { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { type Result, Err } from "../../../shared/result";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { ILoginService } from "../../../Domain/services/auth/ILoginService";
import type { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITokenService } from "../../../Domain/services/auth/token/ITokenService";
import type { PlanService } from "../plan/PlanService";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { ISuperAdminRepository } from "../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Student } from "../../../Domain/models/Student";
import type { FacultyManager } from "../../../Domain/models/FacultyManager";
import type { SuperAdmin } from "../../../Domain/models/SuperAdmin";
import type { PlanType } from "../../../Domain/types";
import type { Faculty } from "../../../Domain/models/Faculty";
import type { University } from "../../../Domain/models/University";
import { AssistantLoginStrategy } from "./login/strategies/AssistantLoginStrategy";
import { FacultyManagerLoginStrategy } from "./login/strategies/FacultyManagerLoginStrategy";
import { StudentLoginStrategy } from "./login/strategies/StudentLoginStrategy";
import { SuperAdminLoginStrategy } from "./login/strategies/SuperAdminLoginStrategy";
import type { LoginCandidates, LoginRole, LoginRoleStrategy } from "./login/strategies/types";

// Same bcrypt delay for non-existing users to mitigate email timing leaks.
const DUMMY_HASH = "$2b$12$invalidhashfortimingnoopXXXXXXXXXXXXXXXXXX";

export class LoginService implements ILoginService {
  private readonly strategies: LoginRoleStrategy[];
  private readonly strategyByRole: Record<LoginRole, LoginRoleStrategy>;

  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenService: ITokenService,
    private readonly planService: PlanService,
    private readonly universityRepo: IUniversityRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly superAdminRepo: ISuperAdminRepository,
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly logger: ILogger,
  ) {
    const superAdminStrategy = new SuperAdminLoginStrategy(
      this.superAdminRepo,
      this.twoFactorService,
      this.tokenService,
      this.comparePasswordOrDummy.bind(this),
      this.buildSuperAdminToken.bind(this),
    );

    const facultyManagerStrategy = new FacultyManagerLoginStrategy(
      this.facultyManagerRepo,
      this.twoFactorService,
      this.tokenService,
      this.comparePasswordOrDummy.bind(this),
      this.buildFacultyManagerToken.bind(this),
    );

    const assistantStrategy = new AssistantLoginStrategy(
      this.assistantRepo,
      this.twoFactorService,
      this.comparePasswordOrDummy.bind(this),
      this.buildAssistantToken.bind(this),
    );

    const studentStrategy = new StudentLoginStrategy(
      this.studentRepo,
      this.twoFactorService,
      this.comparePasswordOrDummy.bind(this),
      this.buildStudentToken.bind(this),
    );

    this.strategies = [superAdminStrategy, facultyManagerStrategy, assistantStrategy, studentStrategy];
    this.strategyByRole = {
      super_admin: superAdminStrategy,
      faculty_manager: facultyManagerStrategy,
      assistant: assistantStrategy,
      student: studentStrategy,
    };
  }

  private async comparePasswordOrDummy(password: string, hash?: string | null): Promise<boolean> {
    if (!hash) {
      await bcrypt.compare(password, DUMMY_HASH);
      return false;
    }
    return bcrypt.compare(password, hash);
  }

  private resolvePlanExpiry(faculty: Faculty | null, university: University | null): string | null {
    const now = new Date();
    if (faculty?.licenseActive && (!faculty.licenseExpiresAt || faculty.licenseExpiresAt > now)) {
      return faculty.licenseExpiresAt ? faculty.licenseExpiresAt.toISOString() : null;
    }
    if (university?.licenseActive && (!university.licenseExpiresAt || university.licenseExpiresAt > now)) {
      return university.licenseExpiresAt ? university.licenseExpiresAt.toISOString() : null;
    }
    return null;
  }

  private async buildAssistantToken(assistant: Assistant): Promise<{ token: string; facultyLogoUrl: string | null }> {
    const [effectivePlan, univRes, facRes] = await Promise.all([
      this.planService.resolveEffectivePlan(assistant),
      assistant.universityId ? this.universityRepo.findById(assistant.universityId) : Promise.resolve(null),
      assistant.facultyId ? this.facultyRepo.findById(assistant.facultyId) : Promise.resolve(null),
    ]);
    const university = univRes?.ok ? (univRes.value ?? null) : null;
    const faculty = facRes?.ok ? (facRes.value ?? null) : null;
    const planExpiresAt = this.resolvePlanExpiry(faculty, university);

    const token = this.tokenService.generateToken(
      assistant.id,
      assistant.email,
      "assistant",
      assistant.firstName,
      assistant.lastName,
      effectivePlan,
      {
        universityId: assistant.universityId,
        universityShortName: university?.shortName ?? null,
        universityName: university?.name ?? null,
        facultyId: assistant.facultyId,
        facultyShortName: faculty?.shortName ?? null,
        facultyName: faculty?.name ?? null,
        departmentId: assistant.departmentId,
        chairId: assistant.chairId,
        planExpiresAt,
      },
    );
    return { token, facultyLogoUrl: faculty?.logoUrl ?? null };
  }

  private async buildStudentToken(student: Student): Promise<{ token: string; facultyLogoUrl: string | null }> {
    const [effectivePlan, univRes, facRes] = await Promise.all([
      this.planService.resolveEffectivePlanByInstitution({
        facultyId: student.facultyId,
        universityId: student.universityId,
      }),
      student.universityId ? this.universityRepo.findById(student.universityId) : Promise.resolve(null),
      student.facultyId ? this.facultyRepo.findById(student.facultyId) : Promise.resolve(null),
    ]);
    const university = univRes?.ok ? (univRes.value ?? null) : null;
    const faculty = facRes?.ok ? (facRes.value ?? null) : null;
    const planExpiresAt = this.resolvePlanExpiry(faculty, university);

    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName, effectivePlan, {
      universityId: student.universityId ?? null,
      universityShortName: university?.shortName ?? null,
      universityName: university?.name ?? null,
      facultyId: student.facultyId ?? null,
      facultyShortName: faculty?.shortName ?? null,
      facultyName: faculty?.name ?? null,
      departmentId: null,
      chairId: null,
      planExpiresAt,
    });
    return { token, facultyLogoUrl: faculty?.logoUrl ?? null };
  }

  private buildSuperAdminToken(admin: SuperAdmin): string {
    return this.tokenService.generateToken(
      admin.id,
      admin.email,
      "super_admin",
      admin.firstName,
      admin.lastName,
      "institution",
      {
        universityId: null,
        universityShortName: null,
        universityName: null,
        facultyId: null,
        facultyShortName: null,
        facultyName: null,
        departmentId: null,
        chairId: null,
        planExpiresAt: null,
      },
    );
  }

  private async buildFacultyManagerToken(manager: FacultyManager): Promise<string> {
    const facRes = await this.facultyRepo.findById(manager.facultyId);
    const faculty = facRes?.ok ? facRes.value : null;
    const univId = faculty?.universityId ?? null;
    const univRes = univId ? await this.universityRepo.findById(univId) : null;
    const university = univRes?.ok ? univRes.value : null;

    const fmPlan: PlanType = await this.planService.resolveEffectivePlanByInstitution({
      facultyId: manager.facultyId,
      universityId: univId,
    });
    const planExpiresAt = this.resolvePlanExpiry(faculty, university);

    return this.tokenService.generateToken(
      manager.id,
      manager.email,
      "faculty_manager",
      manager.firstName,
      manager.lastName,
      fmPlan,
      {
        universityId: univId,
        universityShortName: university?.shortName ?? null,
        universityName: university?.name ?? null,
        facultyId: manager.facultyId,
        facultyShortName: faculty?.shortName ?? null,
        facultyName: faculty?.name ?? null,
        departmentId: null,
        chairId: null,
        planExpiresAt,
      },
    );
  }

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    const [superAdminResult, facultyManagerResult, assistantResult, studentResult] = await Promise.all([
      this.superAdminRepo.findByEmail(email),
      this.facultyManagerRepo.findByEmail(email),
      this.assistantRepo.findByEmail(email),
      this.studentRepo.findByEmail(email),
    ]);

    if (!superAdminResult.ok) return superAdminResult;
    if (!facultyManagerResult.ok) return facultyManagerResult;
    if (!assistantResult.ok) return assistantResult;
    if (!studentResult.ok) return studentResult;

    const candidates: LoginCandidates = {
      superAdmin: superAdminResult.value,
      facultyManager: facultyManagerResult.value,
      assistant: assistantResult.value,
      student: studentResult.value,
    };

    for (const strategy of this.strategies) {
      const result = await strategy.tryLogin({ email, password, candidates });
      if (result) return result;
    }

    this.logger.warn("[LoginService] failed login attempt", { email });
    return Err("Pogresan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
  }

  async verify2FA(email: string, code: string): Promise<Result<LoginResult>> {
    const verifyResult = await this.twoFactorService.verifyCode(email, code);
    if (!verifyResult.ok) return verifyResult;

    const identity = verifyResult.value;
    if (!identity) return Err("Korisnik nije pronadjen", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const strategy = this.strategyByRole[identity.role as LoginRole];
    if (!strategy) return Err("Korisnik nije pronadjen", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const result = await strategy.verifyIdentity(identity);
    if (result) return result;

    return Err("Korisnik nije pronadjen", StatusByCode[ErrorCode.UNAUTHORIZED]);
  }

  async refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> {
    const strategy = this.strategyByRole[role];
    if (!strategy.refreshToken) {
      return Err("Nepodrzano osvezavanje tokena", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }
    return strategy.refreshToken(userId);
  }
}
