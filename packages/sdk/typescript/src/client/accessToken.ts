import { jwtDecode } from "jwt-decode";

/**
 * The access token is held here and nowhere else: not in storage, where any script on the page
 * could read it. It is gone after a reload and fetched again with the httpOnly refresh cookie.
 */
let current: { token: string; receivedAt: number } | null = null;

export const getAccessToken = (): string | null => current?.token ?? null;

export function setAccessToken(token: string | null | undefined): void {
  if (token && current?.token === token) return;
  current = token ? { token, receivedAt: Date.now() } : null;
}

/**
 * Seconds of validity left, counted from the moment the token arrived, so a device with a wrong
 * clock or time zone does not mistake a good token for an expired one. `null` when unknown.
 */
export function accessTokenSecondsLeft(): number | null {
  if (!current) return null;
  try {
    const { exp, iat } = jwtDecode<{ exp?: number; iat?: number }>(current.token);
    if (!exp) return null;
    const lifetime = exp - (iat ?? current.receivedAt / 1000);
    return lifetime - (Date.now() - current.receivedAt) / 1000;
  } catch {
    return null;
  }
}
