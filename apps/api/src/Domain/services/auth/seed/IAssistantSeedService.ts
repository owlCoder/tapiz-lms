import { Result } from "../../../../shared/result";

export interface IAssistantSeedService {
 seedAssistant(email: string, password: string, firstName: string, lastName: string, secretKey: string): Promise<Result<void>>;
}