import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import TextInput from '../components/ui/TextInput';
import TagInput from '../components/ui/TagInput';
import FormField from '../components/ui/FormField';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import {
  EMPTY_RECIPIENT_FORM,
  MAX_TAGS,
  recipientSchema,
  type RecipientFormValues,
} from '../validation/recipient.schema';
import { createRecipient } from '../api/recipients.api';
import { getApiErrorBody, getErrorMessage } from '../api/errors';
import { getFieldErrors } from '../api/fieldErrors';
import { useToast } from '../context/ToastContext';
import type { CreateRecipientInput } from '../types/recipient.types';

const FORM_FIELDS: ReadonlyArray<keyof RecipientFormValues> = ['name', 'email', 'phone', 'tags'];

function isFormField(field: string): field is keyof RecipientFormValues {
  return (FORM_FIELDS as readonly string[]).includes(field);
}

/** Turns form values into the API payload: an empty phone is simply left out. */
function toCreateInput(values: RecipientFormValues): CreateRecipientInput {
  return {
    name: values.name,
    email: values.email,
    tags: values.tags,
    ...(values.phone ? { phone: values.phone } : {}),
  };
}

/** Create recipient page, connected to the API (Phase 12). */
function RecipientFormPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RecipientFormValues>({
    resolver: zodResolver(recipientSchema),
    mode: 'onTouched',
    defaultValues: EMPTY_RECIPIENT_FORM,
  });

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
      const created = await createRecipient(toCreateInput(values));
      showToast(`Recipient ${created.name} was created.`);
      navigate('/recipients');
    } catch (error: unknown) {
      handleServerError(error);
    }
  });

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">New recipient</h1>
      <p className="mt-1 text-sm text-slate-600">Fields marked * are required.</p>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {submitError ? <Alert variant="error">{submitError}</Alert> : null}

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
            to="/recipients"
            className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </Link>
          <Button type="submit" isLoading={isSubmitting} loadingText="Saving…">
            Create recipient
          </Button>
        </div>
      </form>
    </div>
  );
}

export default RecipientFormPage;
