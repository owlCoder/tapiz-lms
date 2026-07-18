/** Zahtev koji consent ekran šalje na POST /oauth/authorize (parametri stižu iz query-ja klijenta). */
export interface OAuthAuthorizeRequestDto {
  client_id: string;
  redirect_uri: string;
  state?: string;
  scope?: string;
  code_challenge: string;
  code_challenge_method: "S256";
}

export interface OAuthAuthorizeResponseDto {
  code: string;
  state: string | null;
}

/** One authorized third-party app for the current user (Settings → connected apps). */
export interface OAuthConnectionDto {
  id: number;
  clientId: string;
  createdAt: string;
  lastUsedAt: string;
}
