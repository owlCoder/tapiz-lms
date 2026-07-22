import { z } from "zod";

export const ExamRegistrationsBodySchema = z.object({
  termName:   z.string().max(200),
  subjectName: z.string().max(200),
  examAt:     z.string().max(50),
  registrations: z.array(z.object({
    lastName:       z.string().max(200),
    firstName:      z.string().max(200),
    indexNumber:    z.union([z.string().max(50), z.number()]),
    enrollmentYear: z.union([z.string().max(50), z.number()]),
    smer:           z.string().max(100),
    registeredAt:   z.string().max(50),
    assignedSlotAt: z.string().max(50).nullable().optional(),
    seatNumber:     z.number().nullable().optional(),
  })).max(5000),
});

export type ExamRegistrationsBody = z.infer<typeof ExamRegistrationsBodySchema>;
export type RegistrationRow      = ExamRegistrationsBody["registrations"][number];
