import { Result } from "../../../shared/result";
import { LoginResult } from "../../../Domain/dto/auth/LoginResult";

export interface ILoginService {
  login(email: string, password: string): Promise<Result<LoginResult>>;
  verify2FA(email: string, code: string): Promise<Result<LoginResult>>;
  refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>>;
}