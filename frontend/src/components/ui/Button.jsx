import { Loader2 } from 'lucide-react';

const variants = {
  primary:
    'bg-[var(--primary)] text-white hover:opacity-90 focus-visible:ring-[var(--primary)]',
  secondary:
    'bg-white text-[var(--text-primary)] border border-[var(--border)] hover:bg-gray-50',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500',
  ghost:
    'bg-transparent text-[var(--text-primary)] hover:bg-gray-100',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-2.5 text-base',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 
        disabled:opacity-50 disabled:cursor-not-allowed 
        ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
