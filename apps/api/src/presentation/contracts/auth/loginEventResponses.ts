import { z } from "zod";

const dateLike = z.string();

/**
 * One recorded sign-in as its owner sees it (#159).
 *
 * `ipPrefix` is the truncated network prefix that was stored, never a full address — see
 * `shared/loginContext.ts` for why the full value is not retained in the first place.
 */
export const loginEventSchema = z.object({
  id: z.number().int(),
  ipPrefix: z.string().nullable(),
  device: z.string().nullable(),
  method: z.string(),
  isNewDevice: z.boolean(),
  createdAt: dateLike,
});

export const loginEventListSchema = z.array(loginEventSchema);
