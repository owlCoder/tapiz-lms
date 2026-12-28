import { z } from "zod";

const attachmentSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1).max(191),
  contentBase64: z.string().min(1),
});

export const sendMessageSchema = z
  .object({
    accountId: z.number().int().positive(),
    to: z.array(z.string().email()).min(1),
    cc: z.array(z.string().email()).optional(),
    bcc: z.array(z.string().email()).optional(),
    subject: z.string().max(998),
    html: z.string().optional(),
    text: z.string().optional(),
    inReplyTo: z.string().optional(),
    references: z.array(z.string()).optional(),
    attachments: z.array(attachmentSchema).max(20).optional(),
  })
  .refine((data) => Boolean(data.html) || Boolean(data.text), {
    message: "Either html or text body is required",
    path: ["html"],
  });

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
