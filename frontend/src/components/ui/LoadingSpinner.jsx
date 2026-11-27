import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({
  size = 'md',
  className = '',
  text = 'Memuat...',
}) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div
      className={`flex flex-col items-center justify-center py-12 ${className}`}
    >
      <Loader2
        className={`animate-spin text-[var(--primary)] ${sizeClasses[size]}`}
      />
      {text && (
        <p className="mt-3 text-sm text-gray-500">{text}</p>
      )}
    </div>
  );
}
