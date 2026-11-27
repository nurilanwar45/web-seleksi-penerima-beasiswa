import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  {
    label,
    error,
    helper,
    type = 'text',
    id,
    className = '',
    required = false,
    ...props
  },
  ref
) {
  const inputId = id || `input-${label?.replace(/\s/g, '-')?.toLowerCase()}`;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[var(--text-primary)]"
        >
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        type={type}
        className={`w-full px-3 py-2 text-sm border rounded-lg bg-white transition-colors
          focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent
          ${
            error
              ? 'border-red-400 focus:ring-red-400'
              : 'border-[var(--border)]'
          }`}
        aria-invalid={!!error}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-red-500">
          {error}
        </p>
      )}
      {helper && !error && (
        <p className="text-xs text-gray-500">{helper}</p>
      )}
    </div>
  );
});

export default Input;
