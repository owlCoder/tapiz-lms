export interface AddStudentForm {
  smer: string;
  indexNumber: string;
  enrollmentYear: string;
  grupa: string;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
}

export interface AddStudentPayload {
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
  grupa?: number | null;
}
