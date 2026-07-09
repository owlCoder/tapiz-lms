export interface StudentQrTokenResult {
  token: string;
  /** Seconds until the token expires — the client should refresh the QR before this elapses. */
  expiresIn: number;
}
