import type { LoginCandidates } from "../../dto/auth/LoginCandidates";
import type { Result } from "../../../shared/result";

export interface ILoginCandidateRepository {
  findCandidatesByEmail(email: string): Promise<Result<LoginCandidates>>;
}
