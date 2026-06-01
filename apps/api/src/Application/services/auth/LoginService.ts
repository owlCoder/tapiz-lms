import type { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { type Result, Err } from "../../../shared/result";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { ILoginService } from "../../../Domain/services/auth/ILoginService";
import type { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ISuperAdminRepository } from "../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { TokenBuilderService } from "./TokenBuilderService";
import { AssistantLoginStrategy } from "./login/strategies/AssistantLoginStrategy";
import { FacultyManagerLoginStrategy } from "./login/strategies/FacultyManagerLoginStrategy";
import { StudentLoginStrategy } from "./login/strategies/StudentLoginStrategy";
import { SuperAdminLoginStrategy } from "./login/strategies/SuperAdminLoginStrategy";
import type { LoginCandidates, LoginRole, LoginRoleStrategy } from "./login/strategies/types";

export class LoginService implements ILoginService {
  private readonly strategies: LoginRoleStrategy[];
  private readonly strategyByRole: Record<LoginRole, LoginRoleStrategy>;

  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenBuilder: TokenBuilderService,
    private readonly superAdminRepo: ISuperAdminRepository,
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly logger: ILogger,
  ) {
    const superAdminStrategy = new SuperAdminLoginStrategy(
      this.superAdminRepo,
      this.twoFactorService,
      this.tokenBuilder.tokenService,
      this.tokenBuilder.comparePasswordOrDummy.bind(this.tokenBuilder),
      this.tokenBuilder.buildSuperAdminToken.bind(this.tokenBuilder),
    );

    const facultyManagerStrategy = new FacultyManagerLoginStrategy(
      this.facultyManagerRepo,
      this.twoFactorService,
      this.tokenBuilder.tokenService,
      this.tokenBuilder.comparePasswordOrDummy.bind(this.tokenBuilder),
      this.tokenBuilder.buildFacultyManagerToken.bind(this.tokenBuilder),
    );

    const assistantStrategy = new AssistantLoginStrategy(
      this.assistantRepo,
      this.twoFactorService,
      this.tokenBuilder.comparePasswordOrDummy.bind(this.tokenBuilder),
      this.tokenBuilder.buildAssistantToken.bind(this.tokenBuilder),
    );

    const studentStrategy = new StudentLoginStrategy(
      this.studentRepo,
      this.twoFactorService,
      this.tokenBuilder.comparePasswordOrDummy.bind(this.tokenBuilder),
      this.tokenBuilder.buildStudentToken.bind(this.tokenBuilder),
    );

    this.strategies = [superAdminStrategy, facultyManagerStrategy, assistantStrategy, studentStrategy];
    this.strategyByRole = {
      super_admin: superAdminStrategy,
      faculty_manager: facultyManagerStrategy,
      assistant: assistantStrategy,
      student: studentStrategy,
    };
  }

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    const [superAdminResult, facultyManagerResult, assistantResult, studentResult] = await Promise.all([
      this.superAdminRepo.findByEmail(email),
      this.facultyManagerRepo.findByEmail(email),
      this.assistantRepo.findByEmail(email),
      this.studentRepo.findByEmail(email),
    ]);

    // A single repo lookup failing (e.g. DB connection pressure on the Aiven free tier)
    // must not fail the whole login when another role's lookup succeeded. Treat an errored
    // lookup as "no candidate for this role"; only fail if every lookup errored.
    const results = [superAdminResult, facultyManagerResult, assistantResult, studentResult];
    if (results.every((res) => !res.ok)) {
      this.logger.error("[LoginService] all role lookups failed", { email });
      return superAdminResult as Result<LoginResult>;
    }
    for (const res of results) {
      if (!res.ok) this.logger.warn("[LoginService] role lookup failed, skipping", { email });
    }

    const candidates: LoginCandidates = {
      superAdmin: superAdminResult.ok ? superAdminResult.value : null,
      facultyManager: facultyManagerResult.ok ? facultyManagerResult.value : null,
      assistant: assistantResult.ok ? assistantResult.value : null,
      student: studentResult.ok ? studentResult.value : null,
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
