import React from "react";

/**
 * PUBLIC_INTERFACE
 */
export default function CurrencySelect({
  id,
  label,
  value,
  onChange,
  options,
  disabled
}) {
  /** Accessible currency select dropdown. */
  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="select"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((ccy) => (
          <option key={ccy} value={ccy}>
            {ccy}
          </option>
        ))}
      </select>
    </div>
  );
}
