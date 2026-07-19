import type { Db } from "../../db/index";
import { UniversityRepository } from "../../repositories/institution/UniversityRepository";
import { FacultyRepository } from "../../repositories/institution/FacultyRepository";
import { DepartmentRepository } from "../../repositories/institution/DepartmentRepository";
import { DepartmentQuotaRepository } from "../../repositories/institution/DepartmentQuotaRepository";
import { ChairRepository } from "../../repositories/institution/ChairRepository";
import { StudyProgramRepository } from "../../repositories/institution/StudyProgramRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";

export function buildInstitutionRepositories(
  repoDb: (name: string) => Db,
  logger: ILogger,
): Pick<
  AppRepositories,
  "universityRepo" | "facultyRepo" | "departmentRepo" | "departmentQuotaRepo" | "chairRepo" | "studyProgramRepo"
> {
  return {
    universityRepo: new UniversityRepository(repoDb("UniversityRepository")),
    facultyRepo: new FacultyRepository(repoDb("FacultyRepository"), logger),
    departmentRepo: new DepartmentRepository(repoDb("DepartmentRepository")),
    departmentQuotaRepo: new DepartmentQuotaRepository(repoDb("DepartmentQuotaRepository")),
    chairRepo: new ChairRepository(repoDb("ChairRepository")),
    studyProgramRepo: new StudyProgramRepository(repoDb("StudyProgramRepository")),
  };
}
