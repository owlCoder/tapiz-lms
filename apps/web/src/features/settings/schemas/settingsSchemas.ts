import { z } from "zod";

export const passwordChangeSchema = z.object({
  pwCurrent: z.string().min(1),
  pwNew: z.string().min(8),
  pwConfirm: z.string().min(1),
}).refine(d => d.pwNew === d.pwConfirm, {
  message: "Lozinke se ne poklapaju",
  path: ["pwConfirm"],
});

export const profileStudentSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  grupa: z.string().regex(/^\d*$/).optional(),
});

export const profileAssistantSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  email: z.string().email().optional().or(z.literal("")),
});

export const deactivationSchema = z.object({
  password: z.string().min(1),
  confirmPassword: z.string().min(1),
}).refine(d => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export type PasswordChangeFields = z.infer<typeof passwordChangeSchema>;
export type ProfileStudentFields = z.infer<typeof profileStudentSchema>;
export type ProfileAssistantFields = z.infer<typeof profileAssistantSchema>;
export type DeactivationFields = z.infer<typeof deactivationSchema>;
