import { z } from "zod";

export const languageSchema = z.enum(["sr", "sr-Cyrl", "en", "hu", "fr"]);
export type Lang = z.infer<typeof languageSchema>;
