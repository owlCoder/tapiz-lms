import { DataSource, Repository } from "typeorm";
import { Assistant } from "../../../Domain/models/Assistant";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { AssistantProfileDto } from "../../../Domain/dto/common/AssistantProfileDto";

export class AssistantRepository implements IAssistantRepository {
  private readonly repo: Repository<Assistant>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Assistant);
  }

  async findByEmail(email: string): Promise<Result<Assistant | null>> {
    try {
      return Ok(await this.repo.findOneBy({ email }));
    } catch {
      return Err("Greška pri pretrazi asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>> {
    try {
      const assistants = await this.repo.find({
        where: { isActive: true },
        order: { lastName: "ASC" },
        select: ["id", "firstName", "lastName", "email"],
      });
      return Ok(assistants);
    } catch {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Assistant>> {
    try {
      const assistant = await this.repo.findOneBy({ id });
      if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(assistant);
    } catch {
      return Err("Greška pri učitavanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(assistant: Partial<Assistant>): Promise<Result<Assistant>> {
    try {
      const entity = this.repo.create(assistant);
      return Ok(await this.repo.save(entity));
    } catch {
      return Err("Greška pri čuvanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(assistant: Assistant): Promise<Result<Assistant>> {
    try {
      return Ok(await this.repo.save(assistant));
    } catch {
      return Err("Greška pri ažuriranju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>> {
    try {
      await this.repo.update(id, { lastLoginAt });
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju poslednje prijave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateTwoFactor(id: number, enabled: boolean): Promise<Result<void>> {
    try {
      await this.repo.update(id, { twoFactorEnabled: enabled });
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju 2FA", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deactivate(id: number): Promise<Result<void>> {
    try {
      await this.repo.update(id, { isActive: false });
      return Ok(undefined);
    } catch {
      return Err("Greška pri deaktivaciji asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getProfile(id: number): Promise<Result<AssistantProfileDto | null>> {
    try {
      const assistant = await this.repo.findOneBy({ id });
      if (!assistant) return Ok(null);
      return Ok({
        email: assistant.email,
        firstName: assistant.firstName,
        lastName: assistant.lastName,
        lastLoginAt: assistant.lastLoginAt,
        createdAt: assistant.createdAt,
      });
    } catch {
      return Err("Greška pri učitavanju profila", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
