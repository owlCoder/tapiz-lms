import { Result } from "../../../../shared/result";
import { LoginResult } from "../../../../Domain/dto/auth/LoginResult";

export interface ITokenService {
  generateToken(userId: number, email: string, role: "assistant" | "student", firstName: string, lastName: string): string;
  refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>>;
}