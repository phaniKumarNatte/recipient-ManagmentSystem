import dotenv from 'dotenv';
import { z } from 'zod';

// This is the ONLY file that reads process.env (Steps 41–42).
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1h'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  MAX_UPLOAD_MB: z.coerce.number().positive().max(20).default(2),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  // Fail fast: the app must not start with a broken configuration.
  throw new Error(`Invalid environment variables:\n${problems}`);
}

export const config = {
  nodeEnv: parsed.data.NODE_ENV,
  isProduction: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
  port: parsed.data.PORT,
  mongoUri: parsed.data.MONGO_URI,
  jwtSecret: parsed.data.JWT_SECRET,
  jwtExpiresIn: parsed.data.JWT_EXPIRES_IN,
  corsOrigin: parsed.data.CORS_ORIGIN,
  maxUploadBytes: parsed.data.MAX_UPLOAD_MB * 1024 * 1024,
} as const;

export type AppConfig = typeof config;
