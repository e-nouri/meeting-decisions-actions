import { z } from "zod";

/** A user as the login shows them. */
export const LoginUser = z.strictObject({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  organization: z.string(),
});
export type LoginUser = z.infer<typeof LoginUser>;

/** The user who makes the request. */
export type CurrentUser = { id: string; organizationId: string };
