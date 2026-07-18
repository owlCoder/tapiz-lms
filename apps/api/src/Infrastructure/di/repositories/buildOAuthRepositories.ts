import type { Db } from "../../db/index";
import { OAuthProfileRepository } from "../../repositories/oauth/OAuthProfileRepository";
import { OAuthGrantRepository } from "../../repositories/oauth/OAuthGrantRepository";
import type { AppRepositories } from "../repositories";

export function buildOAuthRepositories(repoDb: (name: string) => Db): Pick<
  AppRepositories,
  "oauthProfileRepo" | "oauthGrantRepo"
> {
  return {
    oauthProfileRepo: new OAuthProfileRepository(repoDb("OAuthProfileRepository")),
    oauthGrantRepo: new OAuthGrantRepository(repoDb("OAuthGrantRepository")),
  };
}
