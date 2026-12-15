import { z } from 'zod';

export const ProfileRowSchema = z
  .object({
    first_name: z.string(),
    last_name: z.string().nullable(),
    username: z.string().min(1),
  })
  .transform(({ first_name, last_name, username }) => ({
    firstName: first_name,
    ...(last_name && { lastName: last_name }),
    username,
  }));
export type UserProfile = z.infer<typeof ProfileRowSchema>;
