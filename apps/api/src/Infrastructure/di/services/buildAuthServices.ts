import { TokenService } from "../../../Application/services/auth/token/TokenService";
import { TwoFactorService } from "../../../Application/services/auth/twofa/TwoFactorService";
import { TotpSetupService } from "../../../Application/services/auth/twofa/TotpSetupService";
import { StudentAccountService } from "../../../Application/services/auth/account/StudentAccountService";
import { AssistantAccountService } from "../../../Application/services/auth/account/AssistantAccountService";
import { LoginService } from "../../../Application/services/auth/LoginService";
import { TokenBuilderService } from "../../../Application/services/auth/TokenBuilderService";
import { AdminAuthService } from "../../../Application/services/auth/AdminAuthService";
import { AuthService } from "../../../Application/services/auth/AuthService";
import { PlanService } from "../../../Application/services/plan/PlanService";
import { HttpEmailService } from "../../email/HttpEmailService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";
import { RefreshTokenService } from "../../../Application/services/auth/token/RefreshTokenService";
import { WebauthnService } from "../../../Application/services/auth/webauthn/WebauthnService";
import { LoginAnomalyService } from "../../../Application/services/auth/login/LoginAnomalyService";
import { NewSignInMailClient } from "../../../Application/services/auth/login/NewSignInMailClient";

export function buildAuthServices(
  r: AppRepositories,
  logger: ILogger,
  emailService: HttpEmailService,
): Pick<AppServices, "authService" | "twoFactorService" | "webauthnService" | "loginAnomalyService"> {
  const planService = new PlanService(r.universityRepo, r.facultyRepo);
  const tokenService = new TokenService();
  const totpSetupService = new TotpSetupService(r.studentRepo, r.assistantRepo);
  const twoFactorService = new TwoFactorService(
    r.studentRepo,
    r.assistantRepo,
    emailService,
    logger,
    totpSetupService,
    r.superAdminRepo,
    r.facultyManagerRepo,
  );
  const studentAccountSvc = new StudentAccountService(r.studentRepo, emailService, r.studyProgramRepo, r.facultyRepo);
  const assistantAccountSvc = new AssistantAccountService(r.assistantRepo, emailService, r.facultyRepo);
  const tokenBuilder = new TokenBuilderService(tokenService, planService, r.universityRepo, r.facultyRepo);
  const loginService = new LoginService(
    r.studentRepo,
    r.assistantRepo,
    twoFactorService,
    tokenBuilder,
    r.superAdminRepo,
    r.facultyManagerRepo,
    logger,
    r.loginCandidateRepo,
  );
  const adminAuthService = new AdminAuthService(
    twoFactorService,
    r.superAdminRepo,
    r.facultyManagerRepo,
    r.facultyRepo,
    r.universityRepo,
    tokenService,
    planService,
  );
  const authService = new AuthService(studentAccountSvc, assistantAccountSvc, loginService, twoFactorService, adminAuthService, new RefreshTokenService(r.refreshTokenRepo));

  // Reuses the same `tokenBuilder` as password login, so a passkey session is byte-for-byte the
  // session a password would have produced.
  const webauthnService = new WebauthnService(
    r.webauthnCredentialRepo,
    r.studentRepo,
    r.assistantRepo,
    r.superAdminRepo,
    r.facultyManagerRepo,
    tokenBuilder,
    logger,
  );

  // Mail is optional by construction: `isEnabled()` is false without both env vars, and a sign-in
  // is still recorded when it is. Detection degrades to "logged but not notified", never to a
  // failed login.
  const loginAnomalyService = new LoginAnomalyService(
    r.loginEventRepo,
    new NewSignInMailClient({
      baseUrl: process.env.MAIL_SERVICE_URL ?? "",
      secret: process.env.MAIL_SERVICE_SECRET ?? "",
    }),
    logger,
  );

  return { authService, twoFactorService, webauthnService, loginAnomalyService };
}
