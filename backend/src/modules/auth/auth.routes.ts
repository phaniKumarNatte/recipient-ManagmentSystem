import { Router } from 'express';
import { login, me } from './auth.controller';
import { authenticate } from '../../shared/middlewares/auth';

export const authRoutes = Router();

authRoutes.post('/login', login);
authRoutes.get('/me', authenticate, me);
