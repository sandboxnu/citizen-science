import { z } from 'zod';

export const SignInFormSchema = z.object({
  email: z.string().trim().min(1, 'Username is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export const SignUpFormSchema = z.object({
  firstName: z.string().trim().min(1, 'Name is required.'),
  email: z.string().trim().min(1, 'Email is required.'),
  // Lowercased: it's also the `usernames/{username}` document ID.
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Username is required.')
    .refine((name) => !/[@/]/.test(name) && !name.startsWith('.'), {
      message: "Username can't contain @ or /, or start with a period.",
    }),
  password: z.string().min(1, 'Password is required.'),
});

/** The first error message for each field that failed. */
export function firstFieldErrors<T>(error: z.ZodError<T>): Partial<Record<keyof T, string>> {
  const fields = z.flattenError(error).fieldErrors as Partial<Record<keyof T, string[]>>;
  const errors: Partial<Record<keyof T, string>> = {};
  for (const key of Object.keys(fields) as (keyof T)[]) {
    errors[key] = fields[key]?.[0];
  }
  return errors;
}

/** The Firebase error code (`auth/invalid-email`), if `error` has one. */
export const firebaseErrorCode = (error: unknown): string | undefined => {
  const parsed = z.object({ code: z.string() }).safeParse(error);
  return parsed.success ? parsed.data.code : undefined;
};
