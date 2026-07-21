export interface Attendance {
  id: number;
  recordedAt: string;
  student: {
    id: number;
    firstName: string;
    lastName: string;
    indexNumber: number;
    smer: string;
    enrollmentYear: number;
    grupa?: number | null;
  };
  session: {
    id: number;
    sessionNumber: number;
    sessionType: string;
    assistant?: {
      id: number;
      firstName: string;
      lastName: string;
    };
  };
}

export interface MyAttendance {
  id: number;
  recordedAt: string;
  session: {
    id: number;
    sessionNumber: number;
    sessionType: string;
  };
}
