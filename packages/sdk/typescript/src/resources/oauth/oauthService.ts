import { oauthApi } from "../../client/generatedApi";
import type { OAuthAuthorizeRequestDto } from "../../contracts/oauth/models/OAuthDto";

/**
 * LMS kao OAuth identity provider (SSO za Tapiz Boards). Delegates to the generated `OauthApi`
 * client (`client/generatedApi.ts`) — `oauthAuthorize` (Phase 14, see `apps/api/MIGRATIONPLAN.md`)
 * — preserving the pre-existing public signature/return shape (raw `AxiosResponse`). No cast
 * needed: the generated `OauthAuthorizeRequest`/`OauthAuthorize200Response` models are
 * structurally identical to the hand-written `OAuthAuthorizeRequestDto`/`OAuthAuthorizeResponseDto`.
 */
export const oauthService = {
  /** Odobri zahtev klijenta — vraća jednokratni authorization code za redirect nazad. */
  approve: (dto: OAuthAuthorizeRequestDto) => oauthApi.oauthAuthorize(dto),
};
