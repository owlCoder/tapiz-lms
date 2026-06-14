import type { LoginResult } from "../../../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../../../shared/errorCode";
import { Err, Ok, type Result } from "../../../../../shared/result";
import type { IAssistantRepository } from "../../../../../Domain/repositories/assistant/IAssistantRepository";
import type { ITwoFactorService } from "../../../../../Domain/services/auth/twofa/ITwoFactorService";
import type { Assistant } from "../../../../../Domain/models/Assistant";
import type { ComparePasswordFn, LoginAttemptInput, LoginRoleStrategy } from "./types";
import type { TwoFaIdentity } from "../../../../../Domain/types";

type BuildAssistantTokenFn = (assistant: Assistant) => Promise<{ token: string; facultyLogoUrl: string | null }>;

export class AssistantLoginStrategy implements LoginRoleStrategy {
  readonly role = "assistant" as const;

  constructor(
    private readonly assistantRepo: IAssistantRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly comparePasswordOrDummy: ComparePasswordFn,
    private readonly buildAssistantToken: BuildAssistantTokenFn,
  ) {}

  async tryLogin(input: LoginAttemptInput): Promise<Result<LoginResult> | null> {
    const candidate = input.candidates.assistant;
    const match = await this.comparePasswordOrDummy(input.password, candidate?.passwordHash);
    if (!candidate || !match) return null;

    if (!candidate.isActive) {
      return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }

    if (candidate.twoFactorEnabled) {
      const method = (candidate.twoFactorMethod as "email" | "totp") ?? "email";
      if (method === "email") {
        await this.twoFactorService.sendCode(input.email, { id: candidate.id, role: "assistant" });
      } else {
        await this.twoFactorService.storeIdentity(input.email, { id: candidate.id, role: "assistant" });
      }
      return Ok({ twoFactorRequired: true, twoFactorMethod: method, email: input.email });
    }

    const fullResult = await this.assistantRepo.findById(candidate.id);
    if (!fullResult.ok) return fullResult;
    const assistant = fullResult.value;
    // Best-effort, non-critical write — launched before the response and never
    // awaited so a slow/contended DB can't delay or fail login (hot path).
    void this.assistantRepo.updateLastLogin(assistant.id, new Date());
    const { token, facultyLogoUrl } = await this.buildAssistantToken(assistant);
    return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName, facultyLogoUrl });
  }

  async verifyIdentity(identity: TwoFaIdentity): Promise<Result<LoginResult> | null> {
    if (identity.role !== this.role) return null;

    const result = await this.assistantRepo.findById(identity.id);
    if (!result.ok) return result;
    const assistant = result.value;
    if (!assistant || !assistant.isActive) return Err("Korisnik nije pronadjen", StatusByCode[ErrorCode.UNAUTHORIZED]);

    // Best-effort, non-critical write — launched before the response and never
    // awaited so a slow/contended DB can't delay or fail login (hot path).
    void this.assistantRepo.updateLastLogin(assistant.id, new Date());
    const { token, facultyLogoUrl } = await this.buildAssistantToken(assistant);
    return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName, facultyLogoUrl });
  }

  async refreshToken(userId: number): Promise<Result<LoginResult>> {
    const result = await this.assistantRepo.findById(userId);
    if (!result.ok) return result;
    const assistant = result.value;
    if (!assistant || !assistant.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const { token, facultyLogoUrl } = await this.buildAssistantToken(assistant);
    return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName, facultyLogoUrl });
  }
}
