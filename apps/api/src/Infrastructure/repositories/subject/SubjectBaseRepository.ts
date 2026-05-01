import { DataSource, Repository } from "typeorm";
import { Subject } from "../../../Domain/models/Subject";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";

export class SubjectBaseRepository implements ISubjectBaseRepository {
  private readonly repo: Repository<Subject>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Subject);
  }

  async findAll(): Promise<Result<Subject[]>> {
    try {
      const subjects = await this.repo.find({ order: { name: "ASC" }, relations: ["assistant"] });
      return Ok(subjects);
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
      const subjects = await this.repo.find({
        where: { assistant: { id: assistantId }, isActive: true },
        order: { sortOrder: "ASC", name: "ASC" },
      });
      return Ok(subjects);
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Subject | null>> {
    try {
      const subject = await this.repo.findOne({ where: { id }, relations: ["assistant"] });
      return Ok(subject);
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByCode(code: string): Promise<Result<Subject | null>> {
    try {
      const subject = await this.repo.findOneBy({ code });
      return Ok(subject);
    } catch {
      return Err("Greška pri pretrazi predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByNameCodeYear(name: string, code: string, academicYear: string): Promise<Result<Subject | null>> {
    try {
      const subject = await this.repo.findOne({ where: { name, code, academicYear } });
      return Ok(subject);
    } catch {
      return Err("Greška pri pretrazi predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(subject: Partial<Subject>): Promise<Result<Subject>> {
    try {
      const entity = this.repo.create(subject);
      const saved = await this.repo.save(entity);
      return Ok(saved);
    } catch {
      return Err("Greška pri čuvanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(subject: Subject): Promise<Result<Subject>> {
    try {
      const updated = await this.repo.save(subject);
      return Ok(updated);
    } catch {
      return Err("Greška pri ažuriranju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findInactiveByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
      const subjects = await this.repo
        .createQueryBuilder("subject")
        .leftJoin("subject.assistant", "assistant")
        .leftJoin("subject.subjectAssistants", "sa")
        .where("subject.isActive = :active", { active: false })
        .andWhere("(assistant.id = :assistantId OR sa.assistant_id = :assistantId)", { assistantId })
        .getMany();
      return Ok(subjects);
    } catch {
      return Err("Greška pri učitavanju neaktivnih predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    try {
      await this.repo.manager.transaction(async (em) => {
        for (let i = 0; i < orderedIds.length; i++) {
          await em.update(Subject, { id: orderedIds[i], assistant: { id: assistantId } }, { sortOrder: i });
        }
      });
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju redosleda predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
