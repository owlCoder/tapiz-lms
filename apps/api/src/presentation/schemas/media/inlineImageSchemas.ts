import { z } from "zod";

const subjectId = z.coerce.number().int().positive();
const fileId = z.string().uuid();

export const mediaLibrarySubjectParamSchema = z.object({ subjectId });
export const mediaLibraryFileParamSchema = z.object({ subjectId, fileId });
