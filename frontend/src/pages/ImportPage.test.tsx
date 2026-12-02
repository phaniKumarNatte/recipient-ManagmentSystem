import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ImportPage from './ImportPage';
import { importRecipients } from '../api/imports.api';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';

vi.mock('../api/imports.api', () => ({ importRecipients: vi.fn() }));
const mockedImport = vi.mocked(importRecipients);

function csvFile(name = 'recipients.csv', content = 'name,email\nAna,ana@example.com\n'): File {
  return new File([content], name, { type: 'text/csv' });
}

describe('ImportPage', () => {
  beforeEach(() => {
    mockedImport.mockReset();
  });

  it('disables the import button until a file is chosen', () => {
    renderWithProviders(<ImportPage />);
    expect(screen.getByRole('button', { name: 'Import recipients' })).toBeDisabled();
  });

  it('rejects an unsupported file type before uploading', async () => {
    renderWithProviders(<ImportPage />);
    // applyAccept: false lets us pick a file the browser dialog would normally hide
    await userEvent.upload(screen.getByLabelText('File'), csvFile('notes.txt'), { applyAccept: false });

    expect(screen.getByRole('alert')).toHaveTextContent(/please choose a/i);
    expect(screen.getByRole('button', { name: 'Import recipients' })).toBeDisabled();
  });

  it('uploads the file and shows the results with row errors', async () => {
    mockedImport.mockResolvedValue({
      importedCount: 2,
      failedCount: 1,
      errors: [{ row: 3, message: 'email: Invalid email' }],
    });
    renderWithProviders(<ImportPage />);

    await userEvent.upload(screen.getByLabelText('File'), csvFile());
    expect(screen.getByText(/selected: recipients.csv/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Import recipients' }));

    const results = await screen.findByRole('region', { name: 'Import results' });
    expect(within(results).getByText('2 imported, 1 failed.')).toBeInTheDocument();
    expect(within(results).getByText(/row 3:/i)).toBeInTheDocument();
    expect(mockedImport).toHaveBeenCalledWith(expect.any(File), expect.any(Function));
  });

  it('shows the server error message when the upload fails', async () => {
    mockedImport.mockRejectedValue(makeApiError(415, 'UNSUPPORTED_FILE_TYPE', 'Unsupported file type'));
    renderWithProviders(<ImportPage />);

    await userEvent.upload(screen.getByLabelText('File'), csvFile());
    await userEvent.click(screen.getByRole('button', { name: 'Import recipients' }));

    expect(await screen.findByText('Unsupported file type')).toBeInTheDocument();
  });
});
