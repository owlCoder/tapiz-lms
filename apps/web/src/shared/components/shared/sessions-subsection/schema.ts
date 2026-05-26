import { z } from "zod";

export const jwtClaimsSchema = z.object({
  sub: z.number(),
  email: z.string(),
  role: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  exp: z.number(),
  iat: z.number(),
});
