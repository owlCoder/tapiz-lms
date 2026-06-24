export interface Student {
  id: number;
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
  lastName: string;
  firstName: string;
  email: string;
  isActive: boolean;
  isApproved: boolean;
  createdAt: string;
  grupa?: number | null;
}
