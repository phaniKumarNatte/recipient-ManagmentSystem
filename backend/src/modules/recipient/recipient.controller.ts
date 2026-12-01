import type { NextFunction, Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { RecipientModel } from './recipient.model';
import { escapeRegex } from '../../shared/utils/escapeRegex';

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

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const listQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    tag: z.string().trim().toLowerCase().max(30).optional(),
    createdFrom: z.string().regex(DATE_ONLY, 'Use the format YYYY-MM-DD').optional(),
    createdTo: z.string().regex(DATE_ONLY, 'Use the format YYYY-MM-DD').optional(),
  })
  .refine((query) => !query.createdFrom || !query.createdTo || query.createdFrom <= query.createdTo, {
    message: 'createdFrom must be on or before createdTo',
    path: ['createdFrom'],
  });

/** GET /api/recipients (Steps 118, 124–125) — paginated, newest first, soft-deleted excluded. */
export async function listRecipients(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Validation of query parameters (inline)
    const parsed = listQuerySchema.safeParse(req.query);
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
    const { page, limit, search, tag, createdFrom, createdTo } = parsed.data;

    // 2. Query building (search: case-insensitive "contains" on name OR email)
    const filter: Record<string, unknown> = { isDeleted: false };
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: pattern }, { email: pattern }];
    }
    // Filtering (Step 139): exact tag match, and a created-at date range (both ends inclusive)
    if (tag) {
      filter.tags = tag;
    }
    if (createdFrom || createdTo) {
      const range: Record<string, Date> = {};
      if (createdFrom) range.$gte = new Date(`${createdFrom}T00:00:00.000Z`);
      if (createdTo) range.$lte = new Date(`${createdTo}T23:59:59.999Z`);
      filter.createdAt = range;
    }

    // 3. Pagination math + two database queries in parallel
    const skip = (page - 1) * limit;
    const [recipients, total] = await Promise.all([
      RecipientModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
      RecipientModel.countDocuments(filter),
    ]);

    // 4. HTTP response
    res.status(200).json({
      success: true,
      data: {
        items: recipients.map((recipient) => recipient.toJSON()),
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    next(error);
  }
}

/** GET /api/recipients/:id (Step 143) */
export async function getRecipientById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Validation: is this even a valid MongoDB ObjectId?
    const id = req.params.id ?? '';
    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid recipient id' },
      });
      return;
    }

    // 2. Database read (soft-deleted recipients are treated as not found)
    const recipient = await RecipientModel.findOne({ _id: id, isDeleted: false });
    if (!recipient) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Recipient not found' },
      });
      return;
    }

    // 3. HTTP response
    res.status(200).json({ success: true, data: recipient.toJSON() });
  } catch (error: unknown) {
    next(error);
  }
}

const updateRecipientSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email(),
    // An empty string means "remove the phone number".
    phone: z.union([z.literal(''), z.string().trim().regex(PHONE_PATTERN, 'Invalid phone number')]),
    tags: z.array(z.string().trim().min(1).max(30)).max(10),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'Send at least one field to update' });

/** PATCH /api/recipients/:id (Step 147) — partial update. */
export async function updateRecipient(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Validation: id + body (inline, again — notice the duplication with create)
    const id = req.params.id ?? '';
    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid recipient id' },
      });
      return;
    }
    const parsed = updateRecipientSchema.safeParse(req.body);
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
    const { phone, tags, ...rest } = parsed.data;

    // 2. Business rule: the new email must not belong to ANOTHER recipient
    if (rest.email) {
      const existing = await RecipientModel.findOne({ email: rest.email, _id: { $ne: id } });
      if (existing) {
        res.status(409).json({
          success: false,
          error: { code: 'DUPLICATE_EMAIL', message: 'A recipient with this email already exists' },
        });
        return;
      }
    }

    // 3. Build the MongoDB update: $set changed fields, $unset the phone when it was cleared
    const set: Record<string, unknown> = { ...rest };
    if (tags) set.tags = [...new Set(tags.map((tag) => tag.toLowerCase()))];
    if (phone) set.phone = phone;
    const update: Record<string, unknown> = { $set: set };
    if (phone === '') update.$unset = { phone: 1 };

    // 4. Database write (soft-deleted recipients can't be edited)
    const recipient = await RecipientModel.findOneAndUpdate({ _id: id, isDeleted: false }, update, {
      new: true,
      runValidators: true,
    });
    if (!recipient) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Recipient not found' },
      });
      return;
    }

    // 5. HTTP response
    res.status(200).json({ success: true, data: recipient.toJSON() });
  } catch (error: unknown) {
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

/**
 * DELETE /api/recipients/:id (Step 152) — SOFT delete.
 * We keep the document (delivery history still points to it) and just mark it as deleted.
 */
export async function deleteRecipient(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Validation (the same id check, copied a third time)
    const id = req.params.id ?? '';
    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid recipient id' },
      });
      return;
    }

    // 2. Database write: only an active recipient can be deleted (deleting twice → 404)
    const deletedAt = new Date();
    const recipient = await RecipientModel.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt } },
      { new: true },
    );
    if (!recipient) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Recipient not found' },
      });
      return;
    }

    // 3. HTTP response
    res.status(200).json({ success: true, data: { id, deletedAt: deletedAt.toISOString() } });
  } catch (error: unknown) {
    next(error);
  }
}

/** GET /api/recipients/tags (Step 140) — every tag in use, for the filter dropdown. */
export async function getRecipientTags(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tags = await RecipientModel.distinct('tags', { isDeleted: false });
    const sorted = (tags as string[]).sort((a, b) => a.localeCompare(b));
    res.status(200).json({ success: true, data: sorted });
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
