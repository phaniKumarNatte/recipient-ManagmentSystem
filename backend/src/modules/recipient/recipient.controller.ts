import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { RecipientModel } from './recipient.model';

/*
 * ============================================================================
 *  INTENTIONALLY FAT CONTROLLER (step0 baseline — Phases 11–20)
 * ----------------------------------------------------------------------------
 *  Validation, database access, business rules and HTTP responses are all
 *  mixed together here ON PURPOSE. This violates the Single Responsibility
 *  Principle. We will feel the pain as it grows, then fix it in Phase 21.
 * ============================================================================
 */

const PHONE_PATTERN = /^\+?[1-9]\d{7,14}$/;

const createRecipientSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().regex(PHONE_PATTERN, 'Invalid phone number').optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
});

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}

/** GET /api/recipients (Step 118) — newest first, soft-deleted recipients excluded. */
export async function listRecipients(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const recipients = await RecipientModel.find({ isDeleted: false })
      .sort({ createdAt: -1, _id: -1 })
      .limit(100); // temporary cap until pagination (Phase 15)

    res.status(200).json({
      success: true,
      data: { items: recipients.map((recipient) => recipient.toJSON()) },
    });
  } catch (error: unknown) {
    next(error);
  }
}

/** POST /api/recipients (Steps 104–105) */
export async function createRecipient(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Validation (inline)
    const parsed = createRecipientSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: parsed.error.flatten().fieldErrors,
        },
      });
      return;
    }

    // 2. Business rule: normalize tags (lowercase, no duplicates)
    const tags = [...new Set(parsed.data.tags.map((tag) => tag.toLowerCase()))];

    // 3. Business rule: email must be unique (soft-deleted recipients still own their email)
    const existing = await RecipientModel.findOne({ email: parsed.data.email });
    if (existing) {
      res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE_EMAIL', message: 'A recipient with this email already exists' },
      });
      return;
    }

    // 4. Database write
    const recipient = await RecipientModel.create({ ...parsed.data, tags });

    // 5. HTTP response
    res.status(201).json({ success: true, data: recipient.toJSON() });
  } catch (error: unknown) {
    // Two requests can pass the findOne check at the same time; the unique index catches the race.
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE_EMAIL', message: 'A recipient with this email already exists' },
      });
      return;
    }
    next(error);
  }
}
