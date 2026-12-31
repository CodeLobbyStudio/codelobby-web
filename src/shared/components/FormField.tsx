import { useId, useState } from 'react';
import type { InputHTMLAttributes, ReactNode, Ref } from 'react';

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  ref?: Ref<HTMLInputElement>;
  label: ReactNode;
  hint?: string;
  error?: string;
  inputAction?: ReactNode;
  /** Beside the label, on the right (e.g. "Nie pamiętasz hasła?"). */
  labelAction?: ReactNode;
  /** The hint beside the label, on the right, instead of under the field (e.g. "Min. 8 znaków"). */
  hintBesideLabel?: boolean;
};

export function FormField({
  label,
  hint,
  error,
  inputAction,
  labelAction,
  hintBesideLabel = false,
  id,
  className = '',
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...props
}: FormFieldProps) {
  const generatedId = useId();
  // The last message, kept without its words while its place closes, so the form does not jump.
  const [lastError, setLastError] = useState(error);
  if (error && error !== lastError) setLastError(error);
  /*
   * An error that comes while one is in the field (Enter) is read out by itself. Otherwise the focus
   * goes to the field and the error is read with it, so it would be heard twice.
   */
  const [inside, setInside] = useState(false);
  const [listening, setListening] = useState(false);
  const listens = inside && (listening || !error);
  if (listens !== listening) setListening(listens);
  const fieldId = id ?? generatedId;
  const description =
    [describedBy, hint && `${fieldId}-hint`, error && `${fieldId}-error`]
      .filter(Boolean)
      .join(' ') || undefined;
  // Still described by the field (aria-describedby), wherever it stands.
  const hintText = hint && (
    <p id={`${fieldId}-hint`} className="field-hint">
      {hint}
    </p>
  );
  const control = (
    <input
      {...props}
      id={fieldId}
      aria-invalid={error ? true : invalid}
      aria-describedby={description}
    />
  );
  const aside =
    labelAction || (hint && hintBesideLabel) ? (
      <div className="form-field-aside">
        {labelAction}
        {hintBesideLabel && hintText}
      </div>
    ) : null;
  return (
    <div
      className={`form-field${aside ? ' form-field--with-aside' : ''} ${className}`}
      onFocus={() => setInside(true)}
      onBlur={() => setInside(false)}
    >
      <label htmlFor={fieldId}>{label}</label>
      {!hintBesideLabel && hintText}
      {inputAction ? (
        <div className="form-field-with-action">
          {control}
          {inputAction}
        </div>
      ) : (
        control
      )}
      {/*
       * Drawn beside the label, but placed after the field: Tab goes from the e-mail straight to
       * the password, and only then to "Nie pamiętasz hasła?".
       */}
      {aside}
      <div
        className="field-error-slot"
        data-open={error ? '' : undefined}
        role={listens ? 'alert' : undefined}
      >
        <div className="field-error-clip">
          {error ? (
            <p id={`${fieldId}-error`} className="field-error">
              {error}
            </p>
          ) : lastError ? (
            <p
              className="field-error"
              data-text={lastError}
              aria-hidden="true"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
