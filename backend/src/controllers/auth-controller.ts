import type { RequestHandler } from 'express';
import { z } from 'zod';
import { loginUser, registerUser } from '../services/auth-service';

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const register: RequestHandler = async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'A valid email and password of at least 8 characters are required' });
    return;
  }

  const user = await registerUser(parsed.data.email, parsed.data.password);
  res.status(201).json({ user });
};

export const login: RequestHandler = async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'A valid email and password are required' });
    return;
  }

  const result = await loginUser(parsed.data.email, parsed.data.password);
  res.status(200).json(result);
};
