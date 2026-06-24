import apiClient from "../../client/apiClient";
import type {
  OAuthAuthorizeRequestDto,
  OAuthAuthorizeResponseDto,
} from "../../contracts/oauth/models/OAuthDto";

/** LMS kao OAuth identity provider (SSO za Tapiz Boards). */
export const oauthService = {
  /** Odobri zahtev klijenta — vraća jednokratni authorization code za redirect nazad. */
  approve: (dto: OAuthAuthorizeRequestDto) =>
    apiClient.post<OAuthAuthorizeResponseDto>("/oauth/authorize", dto),
};
