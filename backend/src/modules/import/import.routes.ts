import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import { createUploadMiddleware } from '../../shared/middlewares/upload';
import { requireRole } from '../../shared/middlewares/roleCheck';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { FILE_TYPES } from './import.types';
import type { ImportController } from './import.controller';

export function createImportRouter(controller: ImportController): Router {
  const router = Router();

  router.post(
    '/recipients',
    authenticate,
    requireRole('admin'), // checked BEFORE reading the upload: viewers never upload anything
    // The allowed extensions come from FILE_TYPES, so this route never needs editing
    // when a new file type is added.
    createUploadMiddleware({ fieldName: 'file', allowedExtensions: FILE_TYPES }),
    asyncHandler(controller.importRecipients),
  );

  return router;
}
