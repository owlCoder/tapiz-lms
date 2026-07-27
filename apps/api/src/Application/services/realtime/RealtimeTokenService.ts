import Ably from "ably";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";

/**
 * Issues short-lived Ably tokens so the browser never holds the API key.
 *
 * Each token is scoped to exactly one channel, because Ably capabilities are the only thing standing
 * between a signed-in assistant and every other document's presence channel: without the per-channel
 * capability an assistant could subscribe to a document they cannot open. Access is authorised by the
 * caller (the route checks document permission) and then pinned into the token itself.
 *
 * `clientId` is the assistant id, which is what makes presence trustworthy - a client cannot claim to
 * be someone else, because the id is baked into the server-signed token rather than sent by the
 * browser.
 */

/** Presence-only usage, so the capability stays minimal: no history, no channel management. */
const CHANNEL_CAPABILITY: Ably.capabilityOp[] = ["publish", "subscribe", "presence"];

const TOKEN_TTL_MS = 60 * 60 * 1000;

let client: Ably.Rest | null = null;

function getClient(): Ably.Rest | null {
  if (client) return client;
  const key = process.env.ABLY_API_KEY;
  if (!key) return null;
  client = new Ably.Rest({ key });
  return client;
}

/** True when realtime is configured; lets callers degrade instead of erroring on every request. */
export function isRealtimeConfigured(): boolean {
  return Boolean(process.env.ABLY_API_KEY);
}

export class RealtimeTokenService {
  /**
   * @param channelName Fully-qualified channel the token may use, e.g. `doc:42`.
   * @param assistantId Becomes the Ably `clientId`, and therefore the presence identity.
   */
  async issueToken(channelName: string, assistantId: number): Promise<Result<Ably.TokenRequest>> {
    const rest = getClient();
    if (!rest) {
      // Not an error the user caused: realtime is optional and the editor works without it.
      return Err("Realtime nije konfigurisan", StatusByCode[ErrorCode.INTERNAL]);
    }

    try {
      // Promise overload: the SDK also exposes a callback form, so the result is narrowed explicitly.
      const tokenRequest: Ably.TokenRequest = await rest.auth.createTokenRequest({
        clientId: String(assistantId),
        capability: { [channelName]: CHANNEL_CAPABILITY },
        ttl: TOKEN_TTL_MS,
      });
      return Ok(tokenRequest);
    } catch (err) {
      getAppLogger().error("[RealtimeTokenService.issueToken]", err);
      return Err("Greška pri izdavanju realtime tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
