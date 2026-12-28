/**
 * Content-addressable storage key builder: 'sha256/ab/cd/abcd…' per spec
 * section 9's example storage_key comment — 2-char/2-char prefix sharding
 * keeps any single provider "directory" from growing unbounded.
 */
export function objectKeyForSha256(sha256: string): string {
  const hex = sha256.toLowerCase();
  return `sha256/${hex.slice(0, 2)}/${hex.slice(2, 4)}/${hex}`;
}

/** Staging key used before a completed sha256 is known/confirmed (upload_sessions). */
export function stagingKeyForSession(sessionId: string): string {
  return `staging/${sessionId}`;
}
