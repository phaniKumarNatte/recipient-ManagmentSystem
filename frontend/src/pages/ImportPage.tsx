import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import { importRecipients } from '../api/imports.api';
import { getErrorMessage } from '../api/errors';
import type { ImportSummary } from '../types/import.types';

const ACCEPTED_EXTENSIONS = ['.csv', '.xlsx', '.json'];
const MAX_FILE_MB = 2;

/** Checks the file BEFORE uploading, so the user gets instant feedback (Step 181). */
function validateFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!ACCEPTED_EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return `Please choose a ${ACCEPTED_EXTENSIONS.join(', ')} file.`;
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return `The file is larger than ${MAX_FILE_MB} MB.`;
  }
  return null;
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Bulk import page (Steps 181–183). */
function ImportPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setSummary(null);
    setUploadError(null);
    setFile(selected);
    setFileError(selected ? validateFile(selected) : null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || fileError) return;

    setIsUploading(true);
    setProgress(0);
    setUploadError(null);
    try {
      setSummary(await importRecipients(file, setProgress));
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
    } catch (error: unknown) {
      setUploadError(getErrorMessage(error));
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold">Bulk import</h1>
      <p className="mt-1 text-sm text-slate-600">
        Upload a {ACCEPTED_EXTENSIONS.join(', ')} file with the columns <code>name</code>,{' '}
        <code>email</code>, <code>phone</code> and <code>tags</code> (separate several tags with
        &quot;;&quot;). A JSON file must contain an array of objects with the same fields. Maximum {MAX_FILE_MB} MB.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="import-file" className="block text-sm font-medium text-slate-700">
            File
          </label>
          <input
            ref={inputRef}
            id="import-file"
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(',')}
            onChange={handleFileChange}
            disabled={isUploading}
            className="mt-1 block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
          />
          {file && !fileError ? (
            <p className="mt-2 text-sm text-slate-600">
              Selected: {file.name} ({formatSize(file.size)})
            </p>
          ) : null}
          {fileError ? (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {fileError}
            </p>
          ) : null}
        </div>

        {isUploading ? (
          <div>
            <div
              role="progressbar"
              aria-label="Upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
            >
              <div className="h-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {progress < 100 ? `Uploading… ${progress}%` : 'Processing rows…'}
            </p>
          </div>
        ) : null}

        {uploadError ? <Alert variant="error">{uploadError}</Alert> : null}

        <Button type="submit" disabled={!file || fileError !== null} isLoading={isUploading} loadingText="Importing…">
          Import recipients
        </Button>
      </form>

      {summary ? (
        <section aria-label="Import results" className="mt-6 space-y-3">
          <Alert variant={summary.failedCount === 0 ? 'success' : 'info'}>
            {summary.importedCount} imported, {summary.failedCount} failed.
          </Alert>
          {summary.errors.length > 0 ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
              {summary.errors.map((error) => (
                <li key={`${error.row}-${error.message}`} className="px-4 py-2">
                  <span className="font-medium">Row {error.row}:</span> {error.message}
                </li>
              ))}
            </ul>
          ) : null}
          {summary.importedCount > 0 ? (
            <Link to="/recipients" className="inline-block text-sm font-medium text-indigo-700 hover:underline">
              View recipients
            </Link>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

export default ImportPage;
