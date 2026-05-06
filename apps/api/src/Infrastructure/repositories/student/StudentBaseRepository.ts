import { Brackets, DataSource, Repository } from "typeorm";
import { Student } from "../../../Domain/models/Student";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { PageQuery, PageResult } from "../../../core/pagination";

export class StudentBaseRepository implements IStudentBaseRepository {
  private readonly repo: Repository<Student>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Student);
  }

  async findAll(): Promise<Result<Student[]>> {
    try {
      const students = await this.repo.find({
        select: ["id", "smer", "indexNumber", "enrollmentYear", "lastName", "firstName", "email", "isActive", "createdAt", "grupa"],
        order: { indexNumber: "ASC", lastName: "ASC", firstName: "ASC" },
      });
      return Ok(students);
    } catch {
      return Err("Greška pri učitavanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllPaged(query: PageQuery, search?: string, smer?: string, enrollmentYear?: number): Promise<Result<PageResult<Student>>> {
    try {
      const qb = this.repo.createQueryBuilder("student");

      qb.select([
        "student.id",
        "student.smer",
        "student.indexNumber",
        "student.enrollmentYear",
        "student.lastName",
        "student.firstName",
        "student.email",
        "student.isActive",
        "student.createdAt",
        "student.grupa",
      ]);

      qb.orderBy("student.lastName", "ASC")
        .addOrderBy("student.firstName", "ASC")
        .addOrderBy("student.indexNumber", "ASC");

      // Standalone dropdown filters (applied independently of search)
      if (smer?.trim()) {
        qb.andWhere("student.smer = :smer", { smer: smer.trim().toUpperCase() });
      }
      if (enrollmentYear) {
        qb.andWhere("student.enrollmentYear = :enrollmentYear", { enrollmentYear });
      }

      if (search?.trim()) {
        const trimmed = search.trim().toLowerCase();

        // 1. Full structured: "PR 55/2020" or "55/2020"
        const fullMatch = trimmed.match(/^(\w+)?\s*(\d+)\/(\d{4})$/);
        if (fullMatch) {
          const searchSmer = fullMatch[1]?.toUpperCase();
          const indexNumber = parseInt(fullMatch[2], 10);
          const searchEnrollmentYear = parseInt(fullMatch[3], 10);
          qb.andWhere("student.indexNumber = :indexNumber", { indexNumber })
            .andWhere("student.enrollmentYear = :searchEnrollmentYear", { searchEnrollmentYear });
          if (searchSmer) qb.andWhere("student.smer = :searchSmer", { searchSmer });
        }
        // 2. Prefix: "PR 1" or "1"
        else if (/^\w*\s*\d+$/.test(trimmed)) {
          const parts = trimmed.split(/\s+/);
          const searchSmer = parts.length === 2 ? parts[0].toUpperCase() : undefined;
          const prefix = parts.length === 2 ? parts[1] : parts[0];
          qb.andWhere("CAST(student.indexNumber AS TEXT) LIKE :prefix", { prefix: `${prefix}%` });
          if (searchSmer) qb.andWhere("student.smer = :searchSmer", { searchSmer });
        }
        // 3. Generic text search (name, surname, email)
        else {
          qb.andWhere(
            new Brackets((qb2) => {
              qb2.where("LOWER(student.lastName) LIKE :search")
                .orWhere("LOWER(student.firstName) LIKE :search")
                .orWhere("LOWER(student.email) LIKE :search");
            }),
            { search: `%${trimmed}%` }
          );
        }
      }

      const total = await qb.getCount();
      const students = await qb
        .skip((query.page - 1) * query.limit)
        .take(query.limit)
        .getMany();

      return Ok({
        data: students,
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      });
    } catch {
      return Err("Greška pri učitavanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Student>> {
    try {
      const student = await this.repo.findOne({
        where: { id },
        select: ["id", "smer", "indexNumber", "enrollmentYear", "lastName", "firstName", "email", "grupa"],
      });
      if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(student);
    } catch {
      return Err("Greška pri učitavanju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByIdFull(id: number): Promise<Result<Student>> {
    try {
      const student = await this.repo.findOneBy({ id });
      if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(student);
    } catch {
      return Err("Greška pri učitavanju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByEmail(email: string): Promise<Result<Student | null>> {
    try {
      return Ok(await this.repo.findOneBy({ email }));
    } catch {
      return Err("Greška pri pretrazi studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByIndexNumber(smer: string, indexNumber: number, enrollmentYear: number): Promise<Result<Student | null>> {
    try {
      return Ok(await this.repo.findOneBy({ smer, indexNumber, enrollmentYear }));
    } catch {
      return Err("Greška pri pretrazi studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(student: Partial<Student>): Promise<Result<Student>> {
    try {
      const entity = this.repo.create(student);
      return Ok(await this.repo.save(entity));
    } catch {
      return Err("Greška pri čuvanju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(student: Student): Promise<Result<Student>> {
    try {
      return Ok(await this.repo.save(student));
    } catch {
      return Err("Greška pri ažuriranju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async count(): Promise<Result<number>> {
    try {
      return Ok(await this.repo.count());
    } catch {
      return Err("Greška pri brojanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
