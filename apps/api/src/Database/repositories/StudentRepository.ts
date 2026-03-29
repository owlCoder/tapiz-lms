import { AppDataSource } from "../../config/database";
import { Student } from "../../entities/Student";
import { IStudentRepository } from "../../Domain/repositories/IStudentRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class StudentRepository implements IStudentRepository {
  private get repo() {
    return AppDataSource.getRepository(Student);
  }

  async findAll(): Promise<Result<Student[]>> {
    try {
      const students = await this.repo.find({
        select: ["id", "smer", "indexNumber", "enrollmentYear", "lastName", "firstName", "email", "isActive", "createdAt"],
        order: { indexNumber: "ASC", lastName: "ASC", firstName: "ASC" },
      });
      return Ok(students);
    } catch (e) {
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
    } catch (e) {
      return Err("Greška pri učitavanju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByIdFull(id: number): Promise<Result<Student>> {
    try {
      const student = await this.repo.findOneBy({ id });
      if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(student);
    } catch (e) {
      return Err("Greška pri učitavanju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByEmail(email: string): Promise<Result<Student | null>> {
    try {
      return Ok(await this.repo.findOneBy({ email }));
    } catch (e) {
      return Err("Greška pri pretrazi studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByIndexNumber(smer: string, indexNumber: number, enrollmentYear: number): Promise<Result<Student | null>> {
  try {
    const student = await this.repo.findOneBy({ smer, indexNumber, enrollmentYear });
    return Ok(student);
  } catch (e) {
    return Err("Greška pri pretrazi studenata", StatusByCode[ErrorCode.INTERNAL]);
  }
}

  async save(student: Partial<Student>): Promise<Result<Student>> {
    try {
      const entity = this.repo.create(student);
      return Ok(await this.repo.save(entity));
    } catch (e) {
      return Err("Greška pri čuvanju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(student: Student): Promise<Result<Student>> {
    try {
      return Ok(await this.repo.save(student));
    } catch (e) {
      return Err("Greška pri ažuriranju studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async count(): Promise<Result<number>> {
    try {
      return Ok(await this.repo.count());
    } catch (e) {
      return Err("Greška pri brojanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
