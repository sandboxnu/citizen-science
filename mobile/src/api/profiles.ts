import { supabase } from '@/api/supabase';
import { ProfileRowSchema, type UserProfile } from '@/lib/users';

export async function fetchProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('first_name, last_name, username')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  const profile = ProfileRowSchema.safeParse(data);
  return profile.success ? profile.data : null;
}

export async function updateName(userId: string, firstName: string, lastName: string | undefined): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ first_name: firstName, last_name: lastName ?? null })
    .eq('id', userId);
  if (error) throw error;
}
