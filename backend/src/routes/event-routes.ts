import { Router } from 'express';
import {
  addEvent,
  addEventSeats,
  editEvent,
  listEvents,
  removeEvent,
  searchEvents,
} from '../controllers/event-controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validateEventQuery } from '../middleware/validate-event-query';
import { createEventBooking } from '../controllers/booking-controller';

const router = Router();

router.get('/', validateEventQuery, listEvents);
router.get('/search', authenticate, validateEventQuery, searchEvents);
router.post('/', authenticate, requireRole('ADMIN'), addEvent);
router.post('/:id/add-seats', authenticate, requireRole('ADMIN'), addEventSeats);
router.post('/:id/book', authenticate, createEventBooking);
router.put('/:id', authenticate, requireRole('ADMIN'), editEvent);
router.delete('/:id', authenticate, requireRole('ADMIN'), removeEvent);

export default router;
