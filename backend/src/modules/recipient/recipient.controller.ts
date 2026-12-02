import type { Request, Response } from 'express';
import type { RecipientService } from './recipient.service';
import type {
  CreateRecipientInput,
  ListRecipientsQuery,
  RecipientIdParams,
  UpdateRecipientInput,
} from './recipient.validation';

/**
 * THIN controller (Step 163).
 * SRP: its only job is HTTP — read the (already validated) request, call the service,
 * send the response. No validation, no database, no business rules.
 * Errors are thrown by the service and handled by errorHandler (via asyncHandler).
 *
 * Arrow-function properties keep `this` bound when Express calls them.
 */
export class RecipientController {
  constructor(private readonly service: RecipientService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const page = await this.service.list(req.query as unknown as ListRecipientsQuery);
    res.status(200).json({ success: true, data: page });
  };

  getTags = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ success: true, data: await this.service.listTags() });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params as RecipientIdParams;
    res.status(200).json({ success: true, data: await this.service.getById(id) });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const recipient = await this.service.create(req.body as CreateRecipientInput);
    res.status(201).json({ success: true, data: recipient });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params as RecipientIdParams;
    const recipient = await this.service.update(id, req.body as UpdateRecipientInput);
    res.status(200).json({ success: true, data: recipient });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params as RecipientIdParams;
    res.status(200).json({ success: true, data: await this.service.softDelete(id) });
  };
}
