import bcrypt from "bcryptjs";
import { Result, Err, Ok } from "../../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../../shared/errorCode";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IAssistantSeedService } from "../../../../Domain/services/auth/seed/IAssistantSeedService";

const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS ?? "10");

export class AssistantSeedService implements IAssistantSeedService {
  constructor(private readonly assistantRepo: IAssistantRepository) {}

  async seedAssistant(email: string, password: string, firstName: string, lastName: string, secretKey: string): Promise<Result<void>> {
    if (!process.env.SEED_SECRET_KEY || secretKey !== process.env.SEED_SECRET_KEY)
      return Err("Nedozvoljeno", StatusByCode[ErrorCode.FORBIDDEN]);
    const existResult = await this.assistantRepo.findByEmail(email);
    if (!existResult.ok) return existResult;
    if (existResult.value) return Err("Asistent sa tim emailom već postoji", StatusByCode[ErrorCode.CONFLICT]);
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const saveResult = await this.assistantRepo.save({ email, passwordHash, firstName: firstName ?? "Asistent", lastName: lastName ?? "" });
    if (!saveResult.ok) return saveResult;
    return Ok(undefined);
  }
}