import { Router } from 'express';
import { createBooking } from '../controllers/booking-controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createBooking);

export default router;
