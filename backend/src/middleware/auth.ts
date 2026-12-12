import type { RequestHandler } from 'express';
import { supabase } from '../config/supabase';
import type { UserRole } from '../types/auth';
import { toAuthenticatedUser } from '../utils/auth-user';

export const authenticate: RequestHandler = async (req, res, next) => {
  const authorization = req.header('authorization');
  const [scheme, token, ...extraParts] = authorization?.trim().split(/\s+/) ?? [];

  if (scheme !== 'Bearer' || !token || extraParts.length > 0) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  req.authUser = toAuthenticatedUser(data.user);
  next();
};

export const requireRole = (role: UserRole): RequestHandler => (req, res, next) => {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  if (req.authUser.role !== role) {
    res.status(403).json({ error: 'Insufficient permissions' });
    return;
  }

  next();
};