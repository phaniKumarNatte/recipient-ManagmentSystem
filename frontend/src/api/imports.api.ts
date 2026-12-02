import { apiClient } from './client';
import type { ApiSuccess } from '../types/api.types';
import type { ImportSummary } from '../types/import.types';

/**
 * POST /imports/recipients as multipart/form-data (Step 182).
 * `onProgress` receives 0–100 while the file is being uploaded.
 */
export async function importRecipients(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ImportSummary> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<ApiSuccess<ImportSummary>>('/imports/recipients', formData, {
    // Let the browser set multipart/form-data with the correct boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    },
  });
  return response.data.data;
}
