import { Router } from 'express';
import { login, register } from '../controllers/auth-controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/user', authenticate, (req, res) => {
  res.status(200).json({ user: req.authUser });
});
router.get('/admin', authenticate, requireRole('ADMIN'), (req, res) => {
  res.status(200).json({ user: req.authUser });
});

export default router;
