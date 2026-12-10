import React, { forwardRef, useId } from "react";
import { Field, fieldProps } from "./FormInput";

const FormTextarea = forwardRef(function FormTextarea({ label, required, error, hint, className, ...textarea }, ref) {
  const id = useId();
  return (
    <Field {...{ id, label, required, error, hint, className }}>
      <textarea ref={ref} className="adm-input" rows={5} {...fieldProps(id, { required, error, hint })} {...textarea} />
    </Field>
  );
});

export default FormTextarea;
