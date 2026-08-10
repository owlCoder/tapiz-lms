import { randomBytes, createHash, timingSafeEqual } from "crypto";
import type { IApiKeyService, CreatedApiKey } from "../../../Domain/services/apiKey/IApiKeyService";
import type { IApiKeyRepository } from "../../../Domain/repositories/apiKey/IApiKeyRepository";
import type { Result } from "../../../shared/result";
import { ErrCode, Ok } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ApiKey, ApiKeyScope } from "../../../Domain/models/ApiKey";
import { API_KEY_SCOPES } from "../../../Domain/models/ApiKey";
import type { ApiKeyContext } from "../../../Domain/dto/apiKey/ApiKeyContext";
import type { CreateApiKeyDto } from "../../../Domain/dto/apiKey/CreateApiKeyDto";

const KEY_PREFIX_DISPLAY_LEN = 16; // "tp_live_" + 8 hex chars: 64 bits of prefix entropy
const LEGACY_KEY_PREFIX_DISPLAY_LEN = 10;
const MAX_CREATE_ATTEMPTS = 3;

function hashKey(plaintext: string): string {
  return createHash("sha256").update(plaintext).digest("hex");
}

export class ApiKeyService implements IApiKeyService {
  constructor(private readonly repo: IApiKeyRepository) {}

  list(actor: { universityId?: number; facultyId?: number }): Promise<Result<ApiKey[]>> {
    return this.repo.list(actor);
  }

  async create(createdBy: number, dto: CreateApiKeyDto): Promise<Result<CreatedApiKey>> {
    if (!dto.universityId && !dto.facultyId) {
      return ErrCode(MessageCode.API_KEY_BOUND_TARGET_REQUIRED);
    }
    if (dto.universityId && dto.facultyId) {
      return ErrCode(MessageCode.API_KEY_BOUND_TARGET_REQUIRED);
    }
    if (dto.scopes.length === 0 || !dto.scopes.every((s) => (API_KEY_SCOPES as readonly string[]).includes(s))) {
      return ErrCode(MessageCode.API_KEY_SCOPE_INVALID);
    }

    for (let attempt = 0; attempt < MAX_CREATE_ATTEMPTS; attempt += 1) {
      const secret = randomBytes(32).toString("hex");
      const plaintextKey = `tp_live_${secret}`;
      const keyPrefix = plaintextKey.slice(0, KEY_PREFIX_DISPLAY_LEN);
      const keyHash = hashKey(plaintextKey);
      const created = await this.repo.create(createdBy, dto, keyHash, keyPrefix);
      if (created.ok) return Ok({ apiKey: created.value, plaintextKey });
      if (!isUniqueViolation(created.error.cause)) return created;
    }
    return ErrCode(MessageCode.INTERNAL_ERROR);
  }

  async revoke(id: number, scope?: { universityId?: number; facultyId?: number }): Promise<Result<ApiKey>> {
    const existing = await this.repo.findById(id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    if (scope) {
      const ownsIt =
        (scope.universityId !== undefined && existing.value.universityId === scope.universityId) ||
        (scope.facultyId !== undefined && existing.value.facultyId === scope.facultyId);
      if (!ownsIt) {
        // Reported as 404, not 403: a faculty_manager shouldn't be able to distinguish
        // "not yours" from "doesn't exist" by probing ids (avoids leaking other institutions' key ids).
        return ErrCode(MessageCode.API_KEY_NOT_FOUND);
      }
    }
    if (existing.value.revokedAt) return ErrCode(MessageCode.API_KEY_ALREADY_REVOKED);

    const revoked = await this.repo.revoke(id);
    if (!revoked.ok) return revoked;
    if (!revoked.value) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    return Ok(revoked.value);
  }

  async verify(plaintextKey: string): Promise<Result<ApiKeyContext>> {
    if (!plaintextKey.startsWith("tp_live_")) return ErrCode(MessageCode.API_KEY_INVALID);
    const keyPrefix = plaintextKey.slice(0, KEY_PREFIX_DISPLAY_LEN);
    let found = await this.repo.findByPrefix(keyPrefix);
    if (found.ok && !found.value) {
      // Existing keys were issued with the old 10-character prefix. They remain valid until
      // revoked; newly issued keys never use this fallback and are protected by the unique index.
      found = await this.repo.findByLegacyPrefix(plaintextKey.slice(0, LEGACY_KEY_PREFIX_DISPLAY_LEN));
    }
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.API_KEY_INVALID);

    const presentedHash = Buffer.from(hashKey(plaintextKey));
    const storedHash = Buffer.from(found.value.keyHash);
    if (presentedHash.length !== storedHash.length || !timingSafeEqual(presentedHash, storedHash)) {
      return ErrCode(MessageCode.API_KEY_INVALID);
    }
    if (found.value.revokedAt) return ErrCode(MessageCode.API_KEY_REVOKED);

    // Usage telemetry is buffered in Valkey by the integration router. Do not issue a PostgreSQL
    // write on every authenticated machine request; the API Usage Center is the durable aggregate.

    return Ok({
      apiKeyId: found.value.id,
      universityId: found.value.universityId,
      facultyId: found.value.facultyId,
      scopes: found.value.scopes as ApiKeyScope[],
    });
  }

  hasScope(context: ApiKeyContext, scope: ApiKeyScope): boolean {
    return context.scopes.includes(scope);
  }
}

function isUniqueViolation(cause: unknown): boolean {
  return typeof cause === "object" && cause !== null && (cause as { code?: unknown }).code === "23505";
}
