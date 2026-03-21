export interface StudentSubject {
  id: number;
  enrolledAt: string;
  student: {
    id: number;
    firstName: string;
    lastName: string;
    indexNumber: number;
    smer: string;
    email: string;
    isActive: boolean;
  };
}
