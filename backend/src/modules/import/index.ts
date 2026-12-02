import { recipientService } from '../recipient';
import { ImportService } from './import.service';
import { ImportController } from './import.controller';
import { createImportRouter } from './import.routes';
import { importerRegistry } from './importers/importer.registry';

// Manual wiring for the import module. It uses the recipient module only through its index.ts.
const importService = new ImportService(importerRegistry, recipientService);
const importController = new ImportController(importService);

export const importRoutes = createImportRouter(importController);
