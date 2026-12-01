import { describe, expect, it } from 'vitest';
import { loginSchema } from './auth.schema';

function firstError(input: unknown): string | undefined {
  const result = loginSchema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe('loginSchema', () => {
  it('accepts a valid email and password', () => {
    expect(loginSchema.safeParse({ email: 'admin@example.com', password: 'Admin@12345' }).success).toBe(
      true,
    );
  });

  it('requires the email', () => {
    expect(firstError({ email: '', password: 'Admin@12345' })).toBe('Email is required');
  });

  it('rejects an invalid email format', () => {
    expect(firstError({ email: 'not-an-email', password: 'Admin@12345' })).toBe(
      'Enter a valid email address',
    );
  });

  it('requires the password', () => {
    expect(firstError({ email: 'admin@example.com', password: '' })).toBe('Password is required');
  });

  it('rejects a password shorter than 8 characters', () => {
    expect(firstError({ email: 'admin@example.com', password: 'short' })).toBe(
      'Password must be at least 8 characters',
    );
  });
});
