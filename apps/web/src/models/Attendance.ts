export interface Attendance {
  id: number;
  recordedAt: string;
  student: {
    id: number;
    firstName: string;
    lastName: string;
    indexNumber: number;
    smer: string;
  };
  session: {
    id: number;
    sessionNumber: number;
  };
}

export interface MyAttendance {
  id: number;
  recordedAt: string;
  session: {
    id: number;
    sessionNumber: number;
  };
}
