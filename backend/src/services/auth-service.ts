import { supabase } from '../config/supabase';
import type { AuthenticatedUser } from '../types/auth';
import { toAuthenticatedUser } from '../utils/auth-user';
import { HttpError } from '../utils/http-error';

export const registerUser = async (
  email: string,
  password: string,
): Promise<AuthenticatedUser> => {
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    throw new HttpError(400, 'Unable to register with the provided details');
  }

  if (!data.user) {
    throw new HttpError(502, 'Registration did not return a user');
  }

  return toAuthenticatedUser(data.user);
};

export const loginUser = async (
  email: string,
  password: string,
): Promise<{ user: AuthenticatedUser; accessToken: string }> => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user || !data.session?.access_token) {
    throw new HttpError(401, 'Invalid email or password');
  }

  return {
    user: toAuthenticatedUser(data.user),
    accessToken: data.session.access_token,
  };
};
