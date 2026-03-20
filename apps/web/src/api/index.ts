export { authService } from "../services/authService";
export { studentService } from "../services/studentService";
export { sessionService } from "../services/sessionService";
export { attendanceService } from "../services/attendanceService";
export { subjectService } from "../services/subjectService";

import { authService } from "../services/authService";
import { studentService } from "../services/studentService";
import { sessionService } from "../services/sessionService";
import { attendanceService } from "../services/attendanceService";

export const authLogin = (email: string, password: string) => authService.login(email, password);
export const authRegister = (data: Parameters<typeof authService.register>[0]) => authService.register(data);
export const resetStudentPassword = (studentId: number) => authService.resetStudentPassword(studentId);
export const getStudents = () => studentService.getAll();
export const getMe = () => studentService.getMe();
export const getMyAttendance = (subjectId: number) => attendanceService.getMy(subjectId);
export const getAllAttendance = (subjectId: number) => attendanceService.getAll(subjectId);
export const getAttendanceStats = (subjectId: number) => attendanceService.getStats(subjectId);
export const generateQR = (subjectId: number, sessionNumber: number) => sessionService.generate(subjectId, sessionNumber);
export const getSessions = (subjectId: number) => sessionService.getAll(subjectId);
export const scanQR = (payload: { sessionId: number; token: string }) =>
  attendanceService.scan(payload.sessionId, payload.token);
