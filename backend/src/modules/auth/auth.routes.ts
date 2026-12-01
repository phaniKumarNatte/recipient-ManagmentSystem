import { Router } from 'express';
import { login } from './auth.controller';

export const authRoutes = Router();

authRoutes.post('/login', login);
