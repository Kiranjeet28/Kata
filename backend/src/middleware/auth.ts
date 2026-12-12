import type { RequestHandler } from 'express';
import { supabase } from '../config/supabase';
import type { UserRole } from '../types/auth';
import { toAuthenticatedUser } from '../utils/auth-user';
import { HttpError } from '../utils/http-error';

export const authenticate: RequestHandler = async (req, res, next) => {
  const authorization = req.header('authorization');
  const [scheme, token, ...extraParts] = authorization?.trim().split(/\s+/) ?? [];

  if (scheme !== 'Bearer' || !token || extraParts.length > 0) {
    next(new HttpError(401, 'Authentication required'));
    return;
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    next(new HttpError(401, 'Invalid or expired token'));
    return;
  }

  req.authUser = toAuthenticatedUser(data.user);
  next();
};

export const requireRole = (role: UserRole): RequestHandler => (req, res, next) => {
  if (!req.authUser) {
    next(new HttpError(401, 'Authentication required'));
    return;
  }

  if (req.authUser.role !== role) {
    next(new HttpError(403, 'Insufficient permissions'));
    return;
  }

  next();
};