import { useState } from 'react';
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
import { fakeCreateRecipient } from '../mocks/createRecipient.mock';
import type { CreateRecipientInput } from '../types/recipient.types';

/** Turns form values into the API payload: an empty phone is simply left out. */
function toCreateInput(values: RecipientFormValues): CreateRecipientInput {
  return {
    name: values.name,
    email: values.email,
    tags: values.tags,
    ...(values.phone ? { phone: values.phone } : {}),
  };
}

/** Create recipient page (Phase 10). Uses a mock until Phase 12 connects the API. */
function RecipientFormPage() {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdName, setCreatedName] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RecipientFormValues>({
    resolver: zodResolver(recipientSchema),
    mode: 'onTouched',
    defaultValues: EMPTY_RECIPIENT_FORM,
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setCreatedName(null);
    try {
      const created = await fakeCreateRecipient(toCreateInput(values));
      setCreatedName(created.name);
      reset(EMPTY_RECIPIENT_FORM);
    } catch (error: unknown) {
      setSubmitError(error instanceof Error ? error.message : 'Something went wrong');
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
        {createdName ? <Alert variant="success">Recipient {createdName} was created.</Alert> : null}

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
          <Button type="submit" isLoading={isSubmitting} loadingText="Saving…">
            Create recipient
          </Button>
        </div>
      </form>
    </div>
  );
}

export default RecipientFormPage;
