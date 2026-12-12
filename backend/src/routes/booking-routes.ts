import { Router } from 'express';
import {
  cancelHold,
  confirmHold,
  createBooking,
  createHold,
} from '../controllers/booking-controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createBooking);
router.post('/holds', authenticate, createHold);
router.post('/holds/:holdId/confirm', authenticate, confirmHold);
router.delete('/holds/:holdId', authenticate, cancelHold);

export default router;
