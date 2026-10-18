import type { LoginResult } from "../../../../../Domain/dto/auth/LoginResult";
import { MessageCode } from "../../../../../shared/errorCode";
import { Ok, ErrCode, type Result } from "../../../../../shared/result";
import type { ISuperAdminRepository } from "../../../../../Domain/repositories/admin/ISuperAdminRepository";
import type { ITwoFactorService } from "../../../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITokenService } from "../../../../../Domain/services/auth/token/ITokenService";
import type { SuperAdmin } from "../../../../../Domain/models/SuperAdmin";
import type { ComparePasswordFn, LoginAttemptInput, LoginRoleStrategy } from "./types";
import type { TwoFaIdentity } from "../../../../../Domain/types";

export class SuperAdminLoginStrategy implements LoginRoleStrategy {
  readonly role = "super_admin" as const;

  constructor(
    private readonly superAdminRepo: ISuperAdminRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenService: ITokenService,
    private readonly comparePasswordOrDummy: ComparePasswordFn,
    private readonly buildSuperAdminToken: (admin: SuperAdmin) => string,
  ) {}

  async tryLogin(input: LoginAttemptInput): Promise<Result<LoginResult> | null> {
    const admin = input.candidates.superAdmin;
    const match = await this.comparePasswordOrDummy(input.password, admin?.passwordHash);
    if (!admin || !match) return null;

    if (!admin.isActive) {
      return ErrCode(MessageCode.ACCOUNT_DEACTIVATED);
    }

    if (!admin.totpSecret) {
      const tempToken = this.tokenService.generateTempToken(admin.id, this.role);
      return Ok({
        requiresTotpSetup: true,
        tempToken,
        role: this.role,
        email: input.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
      });
    }

    // Best-effort, non-critical write — never block/fail login on it (hot path).
    void this.superAdminRepo.updateLastLogin(admin.id, new Date());
    const challenge = await this.twoFactorService.storeIdentity(input.email, { id: admin.id, role: this.role });
    if (!challenge.ok) return challenge;
    return Ok({ twoFactorRequired: true, twoFactorMethod: "totp", email: input.email, challengeToken: challenge.value });
  }

  async verifyIdentity(identity: TwoFaIdentity): Promise<Result<LoginResult> | null> {
    if (identity.role !== this.role) return null;

    const result = await this.superAdminRepo.findById(identity.id);
    if (!result.ok) return result;
    const admin = result.value;
    if (!admin || !admin.isActive) return ErrCode(MessageCode.USER_NOT_FOUND);

    const token = this.buildSuperAdminToken(admin);
    return Ok({ token, role: this.role, firstName: admin.firstName, lastName: admin.lastName });
  }

  /** Android admin app session refresh: a deactivated admin cannot renew. */
  async refreshToken(userId: number): Promise<Result<LoginResult>> {
    const result = await this.superAdminRepo.findById(userId);
    if (!result.ok) return result;
    const admin = result.value;
    if (!admin || !admin.isActive) return ErrCode(MessageCode.USER_NOT_ACTIVE);
    return Ok({ token: this.buildSuperAdminToken(admin), role: this.role, firstName: admin.firstName, lastName: admin.lastName });
  }
}
