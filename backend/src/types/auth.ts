export type UserRole = 'ADMIN' | 'USER';

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  role: UserRole;
}
