import { z } from "zod";

/** Content payload cap: 512 KB, matching rest-api decision 12. */
const MAX_CONTENT_BYTES = 512 * 1024;

const tiptapDoc = z
  .object({ type: z.literal("doc"), content: z.array(z.unknown()).default([]) })
  .passthrough()
  .refine(
    (doc) => Buffer.byteLength(JSON.stringify(doc), "utf8") <= MAX_CONTENT_BYTES,
    { message: "Sadržaj je prevelik (max 512 KB)" },
  );

export const DocumentPdfBodySchema = z.object({
  title:     z.string().max(300),
  showTitle: z.boolean().optional(),
  content: tiptapDoc,
  pageConfig: z.object({
    orientation: z.enum(["portrait", "landscape"]).optional(),
    size:        z.enum(["A4", "Letter"]).optional(),
    margin:      z.enum(["normal", "narrow", "wide"]).optional(),
  }).optional(),
  header: z.object({
    universityName: z.string().max(200).optional(),
    facultyName:    z.string().max(200).optional(),
    subjectName:    z.string().max(200).optional(),
    academicYear:   z.string().max(20).optional(),
  }).optional(),
  footer: z.object({
    customText:       z.string().max(300).optional(),
    customTextAlign:  z.enum(["left", "center", "right"]).optional(),
    showPageNumber:   z.boolean().optional(),
    pageNumberAlign:  z.enum(["left", "center", "right"]).optional(),
    pageNumberFormat: z.enum(["plain", "withTotal", "withLabel"]).optional(),
  }).optional(),
});

export type DocumentPdfBody = z.infer<typeof DocumentPdfBodySchema>;
export type DocumentPdfHeader = NonNullable<DocumentPdfBody["header"]>;
export type DocumentPdfFooter = NonNullable<DocumentPdfBody["footer"]>;
