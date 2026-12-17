import { supabase } from '@/api/supabase';

export class UsernameNotFoundError extends Error {}
export class UsernameTakenError extends Error {}

export async function signIn(usernameOrEmail: string, password: string): Promise<void> {
  let email = usernameOrEmail;
  if (!email.includes('@')) {
    const { data, error } = await supabase.rpc('email_for_username', { name: email });
    if (error) throw error;
    if (typeof data !== 'string') throw new UsernameNotFoundError();
    email = data;
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(input: {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
  username: string;
}): Promise<void> {
  const { data: available, error: lookupError } = await supabase.rpc('is_username_available', {
    name: input.username,
  });
  if (lookupError) throw lookupError;
  if (!available) throw new UsernameTakenError();

  const { error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { first_name: input.firstName, last_name: input.lastName, username: input.username },
    },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
