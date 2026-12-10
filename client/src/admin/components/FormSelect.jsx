// A labelled drop-down. options = [["value", "Label"], ...] or ["A", "B"]
import React, { forwardRef, useId } from "react";
import { Field, fieldProps } from "./FormInput";

const FormSelect = forwardRef(function FormSelect(
  { label, required, error, hint, className, options, placeholder, ...select },
  ref
) {
  const id = useId();
  return (
    <Field {...{ id, label, required, error, hint, className }}>
      <select ref={ref} className="adm-input" {...fieldProps(id, { required, error, hint })} {...select}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const [value, text] = Array.isArray(option) ? option : [option, option];
          return <option key={value} value={value}>{text}</option>;
        })}
      </select>
    </Field>
  );
});

export default FormSelect;
