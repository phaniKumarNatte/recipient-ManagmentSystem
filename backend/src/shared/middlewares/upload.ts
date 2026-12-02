import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { config } from '../config';
import { ApiError, badRequest } from '../utils/ApiError';

interface UploadOptions {
  /** Name of the multipart form field, e.g. "file". */
  fieldName: string;
  /** Lower-case extensions without the dot, e.g. ['csv', 'xlsx']. */
  allowedExtensions: readonly string[];
}

/** Returns "csv" for "Recipients.CSV". */
export function getFileExtension(fileName: string): string {
  return path.extname(fileName).slice(1).toLowerCase();
}

/**
 * Upload middleware factory (Step 175).
 * - memoryStorage: the file stays in RAM as a Buffer (fine for small imports; nothing on disk).
 * - size limit from MAX_UPLOAD_MB → 413
 * - unknown extension → 415
 * - no file at all → 400
 * The route passes the allowed extensions, so this shared file knows nothing about importers.
 */
export function createUploadMiddleware({ fieldName, allowedExtensions }: UploadOptions) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.maxUploadBytes, files: 1 },
    fileFilter: (_req, file, accept) => {
      if (allowedExtensions.includes(getFileExtension(file.originalname))) {
        accept(null, true);
      } else {
        accept(
          new ApiError(
            415,
            'UNSUPPORTED_FILE_TYPE',
            `Unsupported file type. Allowed: ${allowedExtensions.map((ext) => `.${ext}`).join(', ')}`,
          ),
        );
      }
    },
  }).single(fieldName);

  return (req: Request, res: Response, next: NextFunction): void => {
    upload(req, res, (uploadError: unknown) => {
      if (uploadError) {
        // When multer rejects a file early, part of the upload may still be arriving.
        // Read (and discard) the rest first; otherwise the client sees "connection reset"
        // instead of our 413/415 error message.
        drainRequest(req, () => handleError(uploadError));
        return;
      }
      if (!req.file) {
        next(badRequest(`Please attach a file in the "${fieldName}" field`));
        return;
      }
      next();
    });

    function handleError(error: unknown): void {
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          const maxMb = Math.round(config.maxUploadBytes / 1024 / 1024);
          next(new ApiError(413, 'FILE_TOO_LARGE', `The file is larger than ${maxMb} MB`));
          return;
        }
        next(badRequest(`Upload failed: ${error.message}`));
        return;
      }
      next(error);
    }
  };
}

/** Calls `done` once the whole request body has been received (or immediately if it already was). */
function drainRequest(req: Request, done: () => void): void {
  if (req.readableEnded) {
    done();
    return;
  }
  req.once('end', done);
  req.once('error', done);
  req.resume();
}
