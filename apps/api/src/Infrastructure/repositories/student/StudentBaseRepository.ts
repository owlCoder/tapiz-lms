import { DataSource, Repository } from "typeorm";
import { Student } from "../../../Domain/models/Student";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { paginateQuery, PageQuery, PageResult } from "../../../core/pagination";

export class StudentBaseRepository implements IStudentBaseRepository {
  private readonly repo: Repository<Student>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Student);
  }

  async findAll(): Promise<Result<Student[]>> {
    try {
      const students = await this.repo.find({
        select: ["id", "smer", "indexNumber", "enrollmentYear", "lastName", "firstName", "email", "isActive", "createdAt"],
        order: { indexNumber: "ASC", lastName: "ASC", firstName: "ASC" },
      });
      return Ok(students);
    } catch {
      return Err("Greška pri učitavanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllPaged(query: PageQuery): Promise<Result<PageResult<Student>>> {
    try {
      const result = await paginateQuery(this.repo, query, {
        select: ["id", "smer", "indexNumber", "enrollmentYear", "lastName", "firstName", "email", "isActive", "createdAt"],
        order: { lastName: "ASC", firstName: "ASC", indexNumber: "ASC" },
      });
      return Ok(result);
    } catch {
      return Err("Greška pri učitavanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Student>> {
    try {
      const student = await this.repo.findOne({
        where: { id },
        select: ["id", "smer", "indexNumber", "enrollmentYear", "lastName", "firstName", "email"],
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
