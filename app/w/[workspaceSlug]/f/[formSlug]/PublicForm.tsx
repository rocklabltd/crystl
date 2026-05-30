'use client'

import { useActionState, useEffect, useId, useRef, useState } from "react";

import { initialPublicFormState, type PublicFormField, type PublicFormState } from "./form-state";

type PublicFormProps = {
  action: (state: PublicFormState, formData: FormData) => Promise<PublicFormState>;
  fields: PublicFormField[];
  formSlug: string;
  introText: string | null;
  submitButtonText: string | null;
};

type PublicFormFieldsProps = {
  fields: PublicFormField[];
  formAction: (formData: FormData) => void;
  formSlug: string;
  introText: string | null;
  pending: boolean;
  state: PublicFormState;
  submitButtonText: string | null;
};

type PublicFormStep = {
  description: string;
  fields: PublicFormField[];
  key: string;
  title: string;
};

const CONTACT_FIELD_KEYS = new Set([
  "full_name",
  "email",
  "phone",
  "brand_or_company_name",
  "country",
]);

const FINAL_FIELD_KEYS = new Set([
  "needs_formulation_help",
  "needs_packaging_label_help",
  "extra_notes",
]);

function getFieldOptions(options: unknown): Array<{ label: string; value: string }> {
  if (!Array.isArray(options)) {
    return [];
  }

  return options.flatMap((option) => {
    if (typeof option === "string") {
      return [{ label: option, value: option }];
    }

    if (
      option &&
      typeof option === "object" &&
      "label" in option &&
      "value" in option &&
      typeof option.label === "string" &&
      typeof option.value === "string"
    ) {
      return [{ label: option.label, value: option.value }];
    }

    return [];
  });
}

function getInputType(fieldType: string) {
  switch (fieldType) {
    case "email":
      return "email";
    case "phone":
      return "tel";
    case "number":
      return "number";
    default:
      return "text";
  }
}

function isFieldVisible(field: PublicFormField, values: Record<string, string>) {
  const rule = field.conditional_logic_json as
    | {
        showWhen?: {
          field?: string;
          operator?: string;
          value?: unknown;
        };
      }
    | null;
  const showWhen = rule?.showWhen;

  if (!showWhen?.field || !showWhen.operator) {
    return true;
  }

  const actualValue = values[showWhen.field] ?? "";

  if (showWhen.operator === "in" && Array.isArray(showWhen.value)) {
    return showWhen.value.includes(actualValue);
  }

  if (showWhen.operator === "equals" && typeof showWhen.value === "string") {
    return actualValue === showWhen.value;
  }

  return true;
}

function buildInitialValues(fields: PublicFormField[], stateValues: Record<string, string>) {
  return Object.fromEntries(
    fields.map((field) => [field.field_key, stateValues[field.field_key] ?? ""])
  ) as Record<string, string>;
}

function normalizeStepKey(value: string | null) {
  const normalized = (value || "").trim().toLowerCase();
  return normalized || null;
}

function getFallbackStepKey(field: PublicFormField) {
  if (CONTACT_FIELD_KEYS.has(field.field_key)) {
    return "company-contact";
  }

  if (FINAL_FIELD_KEYS.has(field.field_key)) {
    return "anything-else";
  }

  return "product-details";
}

function getStepTitle(stepKey: string) {
  switch (stepKey) {
    case "company-contact":
      return "Company and contact";
    case "anything-else":
      return "Anything else";
    default:
      return "Product details";
  }
}

function getStepDescription(stepKey: string) {
  switch (stepKey) {
    case "company-contact":
      return "Tell us who you are and how to reach you.";
    case "anything-else":
      return "Add supporting context, optional help requests, and any files.";
    default:
      return "Share the product brief so the team can assess feasibility quickly.";
  }
}

function buildSteps(fields: PublicFormField[]) {
  const steps = new Map<string, PublicFormStep>();
  const orderedKeys: string[] = [];

  for (const field of fields) {
    const stepKey = normalizeStepKey(field.step_key) || getFallbackStepKey(field);

    if (!steps.has(stepKey)) {
      orderedKeys.push(stepKey);
      steps.set(stepKey, {
        description: getStepDescription(stepKey),
        fields: [],
        key: stepKey,
        title: field.step_title?.trim() || getStepTitle(stepKey),
      });
    }

    steps.get(stepKey)?.fields.push(field);
  }

  return orderedKeys.map((stepKey) => {
    const step = steps.get(stepKey);

    if (!step) {
      throw new Error(`Missing step config for ${stepKey}`);
    }

    return step;
  });
}

function validateField(field: PublicFormField, values: Record<string, string>) {
  if (!isFieldVisible(field, values)) {
    return null;
  }

  const value = values[field.field_key] ?? "";

  if (field.required && !value.trim()) {
    return `${field.label} is required`;
  }

  if (!value.trim()) {
    return null;
  }

  if (field.field_type === "email") {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailPattern.test(value) ? null : `${field.label} must be a valid email address`;
  }

  if (field.field_type === "number") {
    return Number.isNaN(Number(value)) ? `${field.label} must be a valid number` : null;
  }

  return null;
}

function getStepErrors(step: PublicFormStep, values: Record<string, string>) {
  const errors: Record<string, string> = {};

  for (const field of step.fields) {
    const error = validateField(field, values);

    if (error) {
      errors[field.field_key] = error;
    }
  }

  return errors;
}

function getFirstStepIndexWithErrors(steps: PublicFormStep[], fieldErrors: Record<string, string>) {
  const errorKeys = new Set(Object.keys(fieldErrors));
  const nextIndex = steps.findIndex((step) => step.fields.some((field) => errorKeys.has(field.field_key)));

  return nextIndex >= 0 ? nextIndex : 0;
}

export function PublicForm({
  action,
  fields,
  formSlug,
  introText,
  submitButtonText,
}: PublicFormProps) {
  const [state, formAction, pending] = useActionState(action, initialPublicFormState);
  const formStateKey = JSON.stringify({ fieldErrors: state.fieldErrors, values: state.values });

  return (
    <PublicFormFields
      key={formStateKey}
      fields={fields}
      formAction={formAction}
      formSlug={formSlug}
      introText={introText}
      pending={pending}
      state={state}
      submitButtonText={submitButtonText}
    />
  );
}

function PublicFormFields({
  fields,
  formAction,
  formSlug,
  introText,
  pending,
  state,
  submitButtonText,
}: PublicFormFieldsProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(fields, state.values)
  );
  const steps = buildSteps(fields);
  const [currentStepIndex, setCurrentStepIndex] = useState(() =>
    getFirstStepIndexWithErrors(steps, state.fieldErrors)
  );
  const [clientFieldErrors, setClientFieldErrors] = useState<Record<string, string>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const formId = useId();
  const fieldErrors = { ...state.fieldErrors, ...clientFieldErrors };
  const serializedFieldErrors = JSON.stringify(fieldErrors);
  const isLastStep = currentStepIndex === steps.length - 1;

  useEffect(() => {
    if (typeof window === "undefined" || window.parent === window) {
      return;
    }

    function postHeight() {
      const element = containerRef.current;

      if (!element) {
        return;
      }

      const nextHeight = Math.ceil(element.getBoundingClientRect().height + 24);
      window.parent.postMessage(
        {
          height: nextHeight,
          slug: formSlug,
          type: "crystl:form-resize",
        },
        "*"
      );
    }

    const element = containerRef.current;

    if (!element) {
      return;
    }

    postHeight();

    const observer = new ResizeObserver(() => {
      postHeight();
    });

    observer.observe(element);
    window.addEventListener("load", postHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener("load", postHeight);
    };
  }, [currentStepIndex, formSlug, serializedFieldErrors, state.message, values]);

  function setFieldValue(fieldKey: string, nextValue: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [fieldKey]: nextValue,
    }));
    setClientFieldErrors((currentErrors) => {
      if (!(fieldKey in currentErrors)) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[fieldKey];
      return nextErrors;
    });
  }

  function handleNextStep() {
    const currentStep = steps[currentStepIndex];
    const nextErrors = getStepErrors(currentStep, values);

    if (Object.keys(nextErrors).length > 0) {
      setClientFieldErrors((currentErrors) => ({
        ...currentErrors,
        ...nextErrors,
      }));
      return;
    }

    setClientFieldErrors({});
    setCurrentStepIndex((current) => Math.min(current + 1, steps.length - 1));
  }

  function handleContinueClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    handleNextStep();
  }

  function renderField(field: PublicFormField, isActiveStep: boolean) {
    const options = getFieldOptions(field.options_json);
    const value = values[field.field_key] ?? "";
    const error = fieldErrors[field.field_key];
    const describedBy = [
      field.help_text ? `${formId}-${field.field_key}-help` : null,
      error ? `${formId}-${field.field_key}-error` : null,
    ]
      .filter(Boolean)
      .join(" ");

    if (!isFieldVisible(field, values)) {
      return null;
    }

    if (field.field_type === "long_text") {
      return (
        <>
          <textarea
            id={`${formId}-${field.field_key}`}
            name={field.field_key}
            className="mt-2 min-h-32 w-full rounded-2xl border border-white/12 bg-[#364149] px-4 py-3 text-sm text-white shadow-sm transition focus:border-white/28 focus:outline-none placeholder:text-white/38"
            placeholder={field.placeholder || ""}
            required={field.required && isActiveStep}
            value={value}
            onChange={(event) => setFieldValue(field.field_key, event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy || undefined}
          />
          {field.help_text ? (
            <p id={`${formId}-${field.field_key}-help`} className="mt-2 text-xs text-white/50">
              {field.help_text}
            </p>
          ) : null}
          {error ? (
            <p id={`${formId}-${field.field_key}-error`} className="mt-2 text-sm text-[#f5b3ab]">
              {error}
            </p>
          ) : null}
        </>
      );
    }

    if (field.field_type === "select") {
      return (
        <>
          <select
            id={`${formId}-${field.field_key}`}
            name={field.field_key}
            className="mt-2 w-full rounded-2xl border border-white/12 bg-[#364149] px-4 py-3 text-sm text-white shadow-sm transition focus:border-white/28 focus:outline-none"
            required={field.required && isActiveStep}
            value={value}
            onChange={(event) => setFieldValue(field.field_key, event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy || undefined}
          >
            <option value="">{field.placeholder || `Select ${field.label.toLowerCase()}`}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {field.help_text ? (
            <p id={`${formId}-${field.field_key}-help`} className="mt-2 text-xs text-white/50">
              {field.help_text}
            </p>
          ) : null}
          {error ? (
            <p id={`${formId}-${field.field_key}-error`} className="mt-2 text-sm text-[#f5b3ab]">
              {error}
            </p>
          ) : null}
        </>
      );
    }

    if (field.field_type === "radio") {
      return (
        <>
          <div className="mt-3 space-y-2" aria-describedby={describedBy || undefined}>
            {options.map((option) => (
              <label
                key={option.value}
                className={[
                  "flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition",
                  value === option.value
                    ? "border-white/20 bg-white text-[#2f3940]"
                    : "border-white/12 bg-[#364149] text-white hover:border-white/24",
                ].join(" ")}
              >
                <input
                  type="radio"
                  name={field.field_key}
                  value={option.value}
                  checked={value === option.value}
                  onChange={(event) => setFieldValue(field.field_key, event.target.value)}
                  required={field.required && isActiveStep}
                  className="sr-only"
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          {field.help_text ? (
            <p id={`${formId}-${field.field_key}-help`} className="mt-2 text-xs text-white/50">
              {field.help_text}
            </p>
          ) : null}
          {error ? (
            <p id={`${formId}-${field.field_key}-error`} className="mt-2 text-sm text-[#f5b3ab]">
              {error}
            </p>
          ) : null}
        </>
      );
    }

    return (
      <>
        <input
          id={`${formId}-${field.field_key}`}
          name={field.field_key}
          type={getInputType(field.field_type)}
          className="mt-2 w-full rounded-2xl border border-white/12 bg-[#364149] px-4 py-3 text-sm text-white shadow-sm transition focus:border-white/28 focus:outline-none placeholder:text-white/38"
          placeholder={field.placeholder || ""}
          required={field.required && isActiveStep}
          value={value}
          onChange={(event) => setFieldValue(field.field_key, event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
        />
        {field.help_text ? (
          <p id={`${formId}-${field.field_key}-help`} className="mt-2 text-xs text-white/50">
            {field.help_text}
          </p>
        ) : null}
        {error ? (
          <p id={`${formId}-${field.field_key}-error`} className="mt-2 text-sm text-[#f5b3ab]">
            {error}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <div
      ref={containerRef}
      className="rounded-[24px] border border-white/14 bg-white/6 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.16)] sm:rounded-[28px] sm:min-h-[760px] sm:p-8"
    >
      <div className="grid gap-2 sm:grid-cols-3">
        {steps.map((step, index) => {
          const isComplete = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;

          return (
            <div
              key={step.key}
              className={[
                "rounded-2xl border px-4 py-3 transition",
                isCurrent
                  ? "border-white/20 bg-white text-[#2f3940]"
                  : isComplete
                    ? "border-white/16 bg-white/12 text-white"
                    : "border-white/10 bg-white/5 text-white/50",
              ].join(" ")}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">Step {index + 1}</p>
              <p className="mt-2 text-sm font-medium">{step.title}</p>
            </div>
          );
        })}
      </div>

      <form action={formAction} className="mt-6 flex flex-col" encType="multipart/form-data" noValidate>
        {state.message ? (
          <p className="rounded-2xl border border-[#f5b3ab]/30 bg-[#f5b3ab]/12 px-4 py-3 text-sm text-[#ffe0db]" aria-live="polite">
            {state.message}
          </p>
        ) : null}

        <div className="flex-1">
          {steps.map((step, index) => {
            const isActiveStep = index === currentStepIndex;

            return (
              <section key={step.key} hidden={!isActiveStep} aria-hidden={!isActiveStep} className="space-y-6">
                <div className="grid gap-4">
                  {step.fields.map((field) => (
                    <div key={field.id}>
                      <label htmlFor={`${formId}-${field.field_key}`} className="block text-sm font-medium text-white">
                        {field.label}
                      </label>
                      {renderField(field, isActiveStep)}
                    </div>
                  ))}

                  {index === steps.length - 1 ? (
                    <>
                      <div>
                        <label htmlFor={`${formId}-attachment`} className="block text-sm font-medium text-white">
                          Attachment
                        </label>
                        <input
                          id={`${formId}-attachment`}
                          name="attachment"
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xlsx,.txt"
                          className="mt-2 w-full rounded-2xl border border-dashed border-white/20 bg-[#364149] px-4 py-3 text-sm text-white/78"
                        />
                        <p className="mt-2 text-xs text-white/50">
                          Optional. PDF, image, Word, Excel, or text file up to 10 MB.
                        </p>
                      </div>

                      <p className="rounded-2xl bg-white/6 px-4 py-4 text-sm text-white/68">
                        {introText
                          ? "Your request goes straight to the team for review. We will come back with the best next step for formulation and manufacturing."
                          : "Your request goes straight to the team for review."}
                      </p>
                    </>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/50">A shorter, staged brief helps the team review faster.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            {currentStepIndex > 0 ? (
              <button
                type="button"
                className="rounded-2xl border border-white/14 px-5 py-3 text-sm font-medium text-white/88 transition hover:border-white/24 hover:bg-white/8"
                onClick={() => setCurrentStepIndex((current) => Math.max(current - 1, 0))}
              >
                Back
              </button>
            ) : null}

            {isLastStep ? (
              <button
                type="submit"
                className="rounded-2xl bg-white px-5 py-3 text-sm font-medium text-[#2f3940] transition disabled:cursor-not-allowed disabled:opacity-60"
                disabled={pending}
              >
                {pending ? "Submitting..." : submitButtonText || "Submit request"}
              </button>
            ) : (
              <button
                type="button"
                key={`continue-${currentStepIndex}`}
                className="rounded-2xl bg-white px-5 py-3 text-sm font-medium text-[#2f3940] transition hover:bg-white/92"
                onClick={handleContinueClick}
              >
                Continue
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

