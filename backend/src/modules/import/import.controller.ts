import type { Request, Response } from 'express';
import type { ImportService } from './import.service';
import { getFileExtension } from '../../shared/middlewares/upload';
import { badRequest } from '../../shared/utils/ApiError';
import { isFileType } from './import.types';

/** POST /api/imports/recipients (Step 176) */
export class ImportController {
  constructor(private readonly service: ImportService) {}

  importRecipients = async (req: Request, res: Response): Promise<void> => {
    // The upload middleware guarantees req.file exists and has an allowed extension.
    const file = req.file;
    if (!file) throw badRequest('Please attach a file');

    const extension = getFileExtension(file.originalname);
    if (!isFileType(extension)) throw badRequest('Unsupported file type');

    const summary = await this.service.importFile(file.buffer, extension);
    res.status(200).json({ success: true, data: summary });
  };
}
