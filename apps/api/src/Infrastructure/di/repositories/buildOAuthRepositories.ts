import type { Db } from "../../db/index";
import { OAuthProfileRepository } from "../../repositories/oauth/OAuthProfileRepository";
import type { AppRepositories } from "../repositories";

export function buildOAuthRepositories(repoDb: (name: string) => Db): Pick<
  AppRepositories,
  "oauthProfileRepo"
> {
  return {
    oauthProfileRepo: new OAuthProfileRepository(repoDb("OAuthProfileRepository")),
  };
}
