import { Result } from "../../../../core/Result";

export interface IAssistantSeedService {
 seedAssistant(email: string, password: string, firstName: string, lastName: string, secretKey: string): Promise<Result<void>>;
}