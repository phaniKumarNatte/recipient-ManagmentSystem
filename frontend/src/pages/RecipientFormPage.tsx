import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm, type FieldNamesMarkedBoolean } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import TextInput from '../components/ui/TextInput';
import TagInput from '../components/ui/TagInput';
import FormField from '../components/ui/FormField';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import {
  EMPTY_RECIPIENT_FORM,
  MAX_TAGS,
  recipientSchema,
  type RecipientFormValues,
} from '../validation/recipient.schema';
import { createRecipient, updateRecipient } from '../api/recipients.api';
import { getApiErrorBody, getErrorMessage } from '../api/errors';
import { getFieldErrors } from '../api/fieldErrors';
import { useToast } from '../context/ToastContext';
import { useRecipient } from '../hooks/useRecipient';
import type {
  CreateRecipientInput,
  Recipient,
  UpdateRecipientInput,
} from '../types/recipient.types';

const FORM_FIELDS: ReadonlyArray<keyof RecipientFormValues> = ['name', 'email', 'phone', 'tags'];

function isFormField(field: string): field is keyof RecipientFormValues {
  return (FORM_FIELDS as readonly string[]).includes(field);
}

/** Turns form values into the create payload: an empty phone is simply left out. */
function toCreateInput(values: RecipientFormValues): CreateRecipientInput {
  return {
    name: values.name,
    email: values.email,
    tags: values.tags,
    ...(values.phone ? { phone: values.phone } : {}),
  };
}

/** Turns an API recipient into form values (Step 148). */
function toFormValues(recipient: Recipient): RecipientFormValues {
  return {
    name: recipient.name,
    email: recipient.email,
    phone: recipient.phone ?? '',
    tags: recipient.tags,
  };
}

/**
 * Keeps only the fields the user actually changed (Step 149).
 * An emptied phone is sent as '' so the backend removes it.
 */
function pickDirty(
  values: RecipientFormValues,
  dirtyFields: Partial<Readonly<FieldNamesMarkedBoolean<RecipientFormValues>>>,
): UpdateRecipientInput {
  const changes: UpdateRecipientInput = {};
  if (dirtyFields.name) changes.name = values.name;
  if (dirtyFields.email) changes.email = values.email;
  if (dirtyFields.phone) changes.phone = values.phone;
  if (dirtyFields.tags) changes.tags = values.tags;
  return changes;
}

/**
 * Create AND edit recipient page (Phases 10–12, 19).
 * Route /recipients/new → create mode. Route /recipients/:id/edit → edit mode.
 */
function RecipientFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = id !== undefined;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitError, setSubmitError] = useState<string | null>(null);

  // In create mode there is nothing to load; useRecipient(undefined) would report "not found".
  const existing = useRecipient(isEdit ? id : undefined);

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty, dirtyFields },
  } = useForm<RecipientFormValues>({
    resolver: zodResolver(recipientSchema),
    mode: 'onTouched',
    defaultValues: EMPTY_RECIPIENT_FORM,
  });

  // When the recipient arrives, fill the form. reset() also makes these the "clean" values.
  useEffect(() => {
    if (existing.recipient) {
      reset(toFormValues(existing.recipient));
    }
  }, [existing.recipient, reset]);

  /** Puts server errors where the user will see them (Step 110). */
  function handleServerError(error: unknown) {
    const body = getApiErrorBody(error);

    if (body?.error.code === 'DUPLICATE_EMAIL') {
      setError('email', { message: body.error.message }, { shouldFocus: true });
      return;
    }

    const fieldErrors = getFieldErrors(error);
    let mappedAny = false;
    for (const [field, message] of Object.entries(fieldErrors)) {
      if (isFormField(field)) {
        setError(field, { message });
        mappedAny = true;
      }
    }
    if (!mappedAny) {
      setSubmitError(getErrorMessage(error));
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      if (isEdit) {
        const updated = await updateRecipient(id, pickDirty(values, dirtyFields));
        showToast(`Recipient ${updated.name} was updated.`);
        navigate(`/recipients/${updated.id}`);
      } else {
        const created = await createRecipient(toCreateInput(values));
        showToast(`Recipient ${created.name} was created.`);
        navigate('/recipients');
      }
    } catch (error: unknown) {
      handleServerError(error);
    }
  });

  if (isEdit && existing.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner label="Loading recipient…" className="h-5 w-5" />
      </div>
    );
  }

  if (isEdit && existing.notFound) {
    return (
      <EmptyState
        title="Recipient not found"
        description="It may have been deleted, or the link is wrong."
        action={
          <Link to="/recipients" className="text-sm font-medium text-indigo-700 hover:underline">
            Back to recipients
          </Link>
        }
      />
    );
  }

  const cancelTo = isEdit ? `/recipients/${id}` : '/recipients';

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">{isEdit ? 'Edit recipient' : 'New recipient'}</h1>
      <p className="mt-1 text-sm text-slate-600">Fields marked * are required.</p>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {submitError ?? existing.error ? (
          <Alert variant="error">{submitError ?? existing.error}</Alert>
        ) : null}

        <TextInput id="name" label="Name *" error={errors.name?.message} {...register('name')} />
        <TextInput
          id="email"
          label="Email *"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextInput
          id="phone"
          label="Phone"
          type="tel"
          hint="Optional. International format, e.g. +15551234567"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Controller
          name="tags"
          control={control}
          render={({ field }) => (
            <FormField
              id="tags"
              label="Tags"
              hint={`Press Enter or comma to add a tag (max ${MAX_TAGS}).`}
              error={errors.tags?.message ?? errors.tags?.[0]?.message}
            >
              {(controlProps) => (
                <TagInput
                  {...controlProps}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  maxTags={MAX_TAGS}
                />
              )}
            </FormField>
          )}
        />

        <div className="flex justify-end gap-3">
          <Link
            to={cancelTo}
            className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </Link>
          <Button
            type="submit"
            isLoading={isSubmitting}
            loadingText="Saving…"
            disabled={isEdit && !isDirty}
          >
            {isEdit ? 'Save changes' : 'Create recipient'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default RecipientFormPage;
