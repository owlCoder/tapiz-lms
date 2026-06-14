import type { LoginResult } from "../../../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../../../shared/errorCode";
import { Err, Ok, type Result } from "../../../../../shared/result";
import type { IFacultyManagerRepository } from "../../../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { ITwoFactorService } from "../../../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITokenService } from "../../../../../Domain/services/auth/token/ITokenService";
import type { FacultyManager } from "../../../../../Domain/models/FacultyManager";
import type { ComparePasswordFn, LoginAttemptInput, LoginRoleStrategy } from "./types";
import type { TwoFaIdentity } from "../../../../../Domain/types";

export class FacultyManagerLoginStrategy implements LoginRoleStrategy {
  readonly role = "faculty_manager" as const;

  constructor(
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenService: ITokenService,
    private readonly comparePasswordOrDummy: ComparePasswordFn,
    private readonly buildFacultyManagerToken: (fm: FacultyManager) => Promise<string>,
  ) {}

  async tryLogin(input: LoginAttemptInput): Promise<Result<LoginResult> | null> {
    const manager = input.candidates.facultyManager;
    const match = await this.comparePasswordOrDummy(input.password, manager?.passwordHash);
    if (!manager || !match) return null;

    if (!manager.isActive) {
      return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }

    if (!manager.totpSecret) {
      const tempToken = this.tokenService.generateTempToken(manager.id, this.role);
      return Ok({
        requiresTotpSetup: true,
        tempToken,
        role: this.role,
        email: input.email,
        firstName: manager.firstName,
        lastName: manager.lastName,
      });
    }

    // Best-effort, non-critical write — never block/fail login on it (hot path).
    void this.facultyManagerRepo.updateLastLogin(manager.id, new Date());
    await this.twoFactorService.storeIdentity(input.email, { id: manager.id, role: this.role });
    return Ok({ twoFactorRequired: true, twoFactorMethod: "totp", email: input.email });
  }

  async verifyIdentity(identity: TwoFaIdentity): Promise<Result<LoginResult> | null> {
    if (identity.role !== this.role) return null;

    const result = await this.facultyManagerRepo.findById(identity.id);
    if (!result.ok) return result;
    const manager = result.value;
    if (!manager || !manager.isActive) return Err("Korisnik nije pronadjen", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const token = await this.buildFacultyManagerToken(manager);
    return Ok({ token, role: this.role, firstName: manager.firstName, lastName: manager.lastName });
  }
}
