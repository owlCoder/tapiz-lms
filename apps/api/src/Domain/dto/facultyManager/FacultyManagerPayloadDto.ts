export interface DepartmentUpdateDto {
  name?: string;
  shortName?: string;
}

export interface ChairUpdateDto {
  name?: string;
  shortName?: string;
}

export interface CreateFacultyAssistantDto {
  firstName: string;
  lastName: string;
  email: string;
  departmentId?: number | null;
  chairId?: number | null;
  password: string;
}
