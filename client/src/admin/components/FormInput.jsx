// A labelled input with a hint and an error message under it.
//   <FormInput label="Name" required error={errors.name?.message} {...register("name")} />
import React, { forwardRef, useId } from "react";

// Shared frame used by FormInput, FormSelect and FormTextarea.
export function Field({ id, label, required, error, hint, className = "", children }) {
  return (
    <div className={`adm-field ${error ? "invalid" : ""} ${className}`}>
      <label htmlFor={id}>
        {label}
        {required && <span className="adm-required" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="adm-field-error" id={`${id}-message`} role="alert">{error}</p>
      ) : (
        hint && <p className="adm-hint" id={`${id}-message`}>{hint}</p>
      )}
    </div>
  );
}

// Accessibility attributes for the control inside a Field.
// eslint-disable-next-line react/only-export-components
export const fieldProps = (id, { required, error, hint }) => ({
  id,
  "aria-required": required || undefined,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error || hint ? `${id}-message` : undefined,
});

const FormInput = forwardRef(function FormInput({ label, required, error, hint, className, ...input }, ref) {
  const id = useId();
  return (
    <Field {...{ id, label, required, error, hint, className }}>
      <input ref={ref} className="adm-input" {...fieldProps(id, { required, error, hint })} {...input} />
    </Field>
  );
});

export default FormInput;
