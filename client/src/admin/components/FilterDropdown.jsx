// A small labelled drop-down for filtering and sorting.
import React from "react";

export default function FilterDropdown({ label, value, onChange, options }) {
  return (
    <label className="adm-filter">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([optionValue, text]) => <option key={optionValue} value={optionValue}>{text}</option>)}
      </select>
    </label>
  );
}
