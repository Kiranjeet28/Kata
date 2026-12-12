import type { RequestHandler } from 'express';
import { HttpError } from '../utils/http-error';
import { eventFiltersSchema } from '../validators/event-validation';

export const validateEventQuery: RequestHandler = (req, res, next) => {
  const result = eventFiltersSchema.safeParse(req.query);
  if (!result.success) {
    next(new HttpError(400, 'Invalid event filters'));
    return;
  }

  res.locals.eventFilters = result.data;
  next();
};
