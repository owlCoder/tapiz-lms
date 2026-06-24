export interface AttendanceStudent {
  id: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  smer: string;
  enrollmentYear: number;
}

export interface AllRow {
  kind: "prisutan" | "odsutan";
  key: number;
  student: AttendanceStudent;
  time: string | null;
}
