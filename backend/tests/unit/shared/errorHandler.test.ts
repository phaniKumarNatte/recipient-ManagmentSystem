import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { errorHandler } from '../../../src/shared/middlewares/errorHandler';
import { ApiError, conflict, notFound } from '../../../src/shared/utils/ApiError';

/** A tiny fake Response that records what the handler sent. */
function fakeResponse() {
  const res = { statusCode: 0, body: undefined as unknown };
  const api = {
    locals: {},
    status(code: number) {
      res.statusCode = code;
      return api;
    },
    json(body: unknown) {
      res.body = body;
      return api;
    },
  };
  return { res, api: api as unknown as Response };
}

function run(error: unknown) {
  const { res, api } = fakeResponse();
  errorHandler(error, { readableEnded: true } as Request, api, (() => undefined) as NextFunction);
  return res;
}

describe('errorHandler', () => {
  it('uses the status, code and message of an ApiError', () => {
    const res = run(notFound('Recipient not found'));
    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Recipient not found' },
    });
  });

  it('includes details when the ApiError has them', () => {
    const res = run(
      new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', { name: ['Too short'] }),
    );
    expect(res.body).toMatchObject({ error: { details: { name: ['Too short'] } } });
  });

  it('turns a ZodError into a 400 with field details', () => {
    const result = z.object({ email: z.string().email() }).safeParse({ email: 'x' });
    const res = run(result.success ? null : result.error);
    expect(res.statusCode).toBe(400);
    expect(res.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR', details: { email: expect.any(Array) } },
    });
  });

  it('turns a MongoDB duplicate key error on email into 409 DUPLICATE_EMAIL', () => {
    const res = run({ code: 11000, keyPattern: { email: 1 } });
    expect(res.statusCode).toBe(409);
    expect(res.body).toMatchObject({ error: { code: 'DUPLICATE_EMAIL' } });
  });

  it('hides the details of unexpected errors behind a generic 500', () => {
    const res = run(new Error('database password is hunter2'));
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('hunter2');
  });

  it('conflict() builds a 409 with the given code', () => {
    const error = conflict('DUPLICATE_EMAIL', 'Taken');
    expect([error.statusCode, error.code, error.message]).toEqual([
      409,
      'DUPLICATE_EMAIL',
      'Taken',
    ]);
  });
});
