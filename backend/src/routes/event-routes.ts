import { Router } from 'express';
import {
  addEvent,
  editEvent,
  listEvents,
  removeEvent,
} from '../controllers/event-controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validateEventQuery } from '../middleware/validate-event-query';

const router = Router();

router.get('/', validateEventQuery, listEvents);
router.post('/', authenticate, requireRole('ADMIN'), addEvent);
router.put('/:id', authenticate, requireRole('ADMIN'), editEvent);
router.delete('/:id', authenticate, requireRole('ADMIN'), removeEvent);

export default router;
