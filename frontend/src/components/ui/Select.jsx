import { forwardRef } from 'react';

const Select = forwardRef(function Select(
  {
    label,
    error,
    id,
    children,
    className = '',
    required = false,
    ...props
  },
  ref
) {
  const selectId =
    id || `select-${label?.replace(/\s/g, '-')?.toLowerCase()}`;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-[var(--text-primary)]"
        >
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={`w-full px-3 py-2 text-sm border rounded-lg bg-white transition-colors
          focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent
          appearance-none bg-no-repeat bg-[right_0.75rem_center] bg-[length:16px]
          bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")]
          ${
            error
              ? 'border-red-400 focus:ring-red-400'
              : 'border-[var(--border)]'
          }`}
        aria-invalid={!!error}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
});

export default Select;
