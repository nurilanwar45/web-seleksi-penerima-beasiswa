const borderColorMap = {
  green: 'border-l-4 border-l-green-500',
  blue: 'border-l-4 border-l-blue-500',
  yellow: 'border-l-4 border-l-yellow-500',
  purple: 'border-l-4 border-l-purple-500',
  red: 'border-l-4 border-l-red-500',
};

const bgColorMap = {
  green: 'bg-[var(--card-green)]',
  blue: 'bg-[var(--card-blue)]',
  yellow: 'bg-[var(--card-yellow)]',
  purple: 'bg-[var(--card-purple)]',
};

export default function Card({
  children,
  className = '',
  borderColor,
  bgColor,
  onClick,
}) {
  return (
    <div
      className={`bg-white rounded-lg shadow-sm border border-[var(--border)]
        ${borderColor ? borderColorMap[borderColor] || '' : ''}
        ${bgColor ? bgColorMap[bgColor] || '' : ''}
        ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}
        ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {children}
    </div>
  );
}
