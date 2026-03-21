import { AppDataSource } from "../../config/database";
import { Assistant } from "../../entities/Assistant";
import { IAssistantRepository } from "../../Domain/repositories/IAssistantRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class AssistantRepository implements IAssistantRepository {
  private get repo() {
    return AppDataSource.getRepository(Assistant);
  }

  async findByEmail(email: string): Promise<Result<Assistant | null>> {
    try {
      return Ok(await this.repo.findOneBy({ email }));
    } catch (e) {
      return Err("Greška pri pretrazi asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAll(): Promise<Result<Assistant[]>> {
    try {
      const assistants = await this.repo.find({
        where: { isActive: true },
        order: { lastName: "ASC" },
        select: ["id", "firstName", "lastName", "email"],
      });
      return Ok(assistants);
    } catch (e) {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Assistant>> {
    try {
      const assistant = await this.repo.findOneBy({ id });
      if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(assistant);
    } catch (e) {
      return Err("Greška pri učitavanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(assistant: Partial<Assistant>): Promise<Result<Assistant>> {
    try {
      const entity = this.repo.create(assistant);
      return Ok(await this.repo.save(entity));
    } catch (e) {
      return Err("Greška pri čuvanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(assistant: Assistant): Promise<Result<Assistant>> {
    try {
      return Ok(await this.repo.save(assistant));
    } catch (e) {
      return Err("Greška pri ažuriranju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
