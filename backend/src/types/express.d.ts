import type { AuthenticatedUser } from './auth';
import type { EventFilters } from './event';

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }

    interface Locals {
      eventFilters?: EventFilters;
    }
  }
}

export {};
