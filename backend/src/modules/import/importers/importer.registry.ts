import type { FileType } from '../import.types';
import type { Importer } from './importer.interface';
import { CsvImporter } from './csv.importer';
import { ExcelImporter } from './excel.importer';
import { JsonImporter } from './json.importer';

/**
 * The registry maps each file type to its importer (Step 188).
 * `Record<FileType, Importer>` makes TypeScript complain if a FileType has no importer —
 * so adding 'json' to FILE_TYPES forces us to register a JsonImporter here.
 */
export const importerRegistry: Record<FileType, Importer> = {
  csv: new CsvImporter(),
  xlsx: new ExcelImporter(),
  json: new JsonImporter(),
};
