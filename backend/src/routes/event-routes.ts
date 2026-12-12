import { Router } from 'express';
import {
  addEvent,
  editEvent,
  listEvents,
  removeEvent,
} from '../controllers/event-controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.get('/', listEvents);
router.post('/', authenticate, requireRole('ADMIN'), addEvent);
router.put('/:id', authenticate, requireRole('ADMIN'), editEvent);
router.delete('/:id', authenticate, requireRole('ADMIN'), removeEvent);

export default router;
