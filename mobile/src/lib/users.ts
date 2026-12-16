import { z } from 'zod';

/** A `users/{uid}` document. */
export const UserProfileSchema = z.object({
  firstName: z.string(),
  lastName: z.string().optional(),
  username: z.string().min(1),
  email: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

/** A `usernames/{username}` document: who holds the username, and their sign-in email. */
export const UsernameDocSchema = z.object({ uid: z.string(), email: z.string() });
