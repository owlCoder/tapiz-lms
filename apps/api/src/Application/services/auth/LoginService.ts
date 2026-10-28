import type { SessionRefreshRole, UserRole } from "../../../Domain/types";
import type { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import { MessageCode } from "../../../shared/errorCode";
import { type Result, ErrCode, Err, Ok, structuredError } from "../../../shared/result";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { ILoginService } from "../../../Domain/services/auth/ILoginService";
import type { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ISuperAdminRepository } from "../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { ILoginCandidateRepository } from "../../../Domain/repositories/auth/ILoginCandidateRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { TokenBuilderService } from "./TokenBuilderService";
import { AssistantLoginStrategy } from "./login/strategies/AssistantLoginStrategy";
import { FacultyManagerLoginStrategy } from "./login/strategies/FacultyManagerLoginStrategy";
import { StudentLoginStrategy } from "./login/strategies/StudentLoginStrategy";
import { SuperAdminLoginStrategy } from "./login/strategies/SuperAdminLoginStrategy";
import type { LoginRole, LoginRoleStrategy } from "./login/strategies/types";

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
    private readonly loginCandidateRepo: ILoginCandidateRepository,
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

  /** Recheck only the authenticated account; never issue tokens or start a 2FA challenge. */
  async verifySessionPassword(userId: number, role: UserRole, password: string): Promise<Result<void>> {
    if (role !== "assistant" && role !== "faculty_manager" && role !== "super_admin") {
      return ErrCode(MessageCode.UNSUPPORTED_ROLE);
    }
    const repo = role === "assistant" ? this.assistantRepo
      : role === "faculty_manager" ? this.facultyManagerRepo : this.superAdminRepo;
    const result = await repo.findById(userId);
    if (!result.ok) return result;
    const account = result.value;
    const matches = await this.tokenBuilder.comparePasswordOrDummy(password, account?.passwordHash);
    if (!account || !matches) {
      // A wrong unlock password must not trigger the SDK's expired-session 401 handling.
      return Err(structuredError(MessageCode.INVALID_CREDENTIALS), 400);
    }
    if (!account.isActive) return ErrCode(MessageCode.ACCOUNT_DEACTIVATED);
    return Ok(undefined);
  }

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    const candidatesResult = await this.loginCandidateRepo.findCandidatesByEmail(email);
    if (!candidatesResult.ok) {
      this.logger.error("[LoginService] candidate lookup failed", { email });
      return candidatesResult as Result<LoginResult>;
    }
    const candidates = candidatesResult.value;

    for (const strategy of this.strategies) {
      const result = await strategy.tryLogin({ email, password, candidates });
      if (result) return result;
    }

    this.logger.warn("[LoginService] failed login attempt", { email });
    return ErrCode(MessageCode.INVALID_CREDENTIALS);
  }

  async verify2FA(email: string, code: string, challengeToken: string): Promise<Result<LoginResult>> {
    const verifyResult = await this.twoFactorService.verifyCode(email, code, challengeToken);
    if (!verifyResult.ok) return verifyResult;

    const identity = verifyResult.value;
    if (!identity) return ErrCode(MessageCode.USER_NOT_FOUND);

    const strategy = this.strategyByRole[identity.role as LoginRole];
    if (!strategy) return ErrCode(MessageCode.USER_NOT_FOUND);

    const result = await strategy.verifyIdentity(identity);
    if (result) return result;

    return ErrCode(MessageCode.USER_NOT_FOUND);
  }

  async refreshToken(userId: number, role: SessionRefreshRole): Promise<Result<LoginResult>> {
    const strategy = this.strategyByRole[role];
    if (!strategy.refreshToken) {
      return ErrCode(MessageCode.UNSUPPORTED_TOKEN_REFRESH);
    }
    return strategy.refreshToken(userId);
  }
}
