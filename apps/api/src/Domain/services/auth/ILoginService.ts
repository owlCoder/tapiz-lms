import type { SessionRefreshRole } from "../../types";
import { Result } from "../../../shared/result";
import { LoginResult } from "../../dto/auth/LoginResult";

export interface ILoginService {
  login(email: string, password: string): Promise<Result<LoginResult>>;
  verify2FA(email: string, code: string, challengeToken: string): Promise<Result<LoginResult>>;
  refreshToken(userId: number, role: SessionRefreshRole): Promise<Result<LoginResult>>;
}