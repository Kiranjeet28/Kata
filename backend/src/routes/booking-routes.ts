import { Router } from 'express';
import {
  cancelHold,
  cancelBooking,
  confirmHold,
  createBooking,
  createHold,
  listMyBookings,
} from '../controllers/booking-controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createBooking);
router.get('/me', authenticate, listMyBookings);
router.post('/:id/cancel', authenticate, cancelBooking);
router.post('/holds', authenticate, createHold);
router.post('/holds/:holdId/confirm', authenticate, confirmHold);
router.delete('/holds/:holdId', authenticate, cancelHold);

export default router;
