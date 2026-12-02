import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { validate } from '../../../src/shared/middlewares/validate';
import { asyncHandler } from '../../../src/shared/utils/asyncHandler';
import { ApiError } from '../../../src/shared/utils/ApiError';

describe('validate middleware', () => {
  const schema = z.object({ name: z.string().trim().min(2) });

  it('replaces req.body with the parsed value and calls next() with no error', () => {
    const req = { body: { name: '  Ana  ' } } as Request;
    const next = jest.fn();
    validate({ body: schema })(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ name: 'Ana' });
  });

  it('passes a 400 ApiError with field details to next() when invalid', () => {
    const next = jest.fn();
    validate({ body: schema })({ body: { name: 'A' } } as Request, {} as Response, next);

    const error: unknown = next.mock.calls[0]?.[0];
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: { name: expect.any(Array) },
    });
  });
});

describe('asyncHandler', () => {
  it('forwards a rejected promise to next(error)', async () => {
    const failure = new Error('boom');
    const next = jest.fn() as jest.MockedFunction<NextFunction>;
    const handler = asyncHandler(async () => {
      throw failure;
    });

    handler({} as Request, {} as Response, next);
    await new Promise((resolve) => setImmediate(resolve));

    expect(next).toHaveBeenCalledWith(failure);
  });
});
