import type { User } from '@supabase/supabase-js';
import type { AuthenticatedUser, UserRole } from '../types/auth';

export const toAuthenticatedUser = (user: User): AuthenticatedUser => {
  const role: UserRole = user.app_metadata.role === 'ADMIN' ? 'ADMIN' : 'USER';

  return {
    id: user.id,
    email: user.email ?? null,
    role,
  };
};
