export default function DataTable({ children, className = '' }) {
  return (
    <div
      className={`w-full overflow-x-auto rounded-2xl border border-[#D4DFE6] bg-white shadow-[0_10px_28px_rgba(24,46,64,0.06)] ${className}`}
    >
      <table className="w-full text-sm text-left">{children}</table>
    </div>
  );
}

export function THead({ children }) {
  return (
    <thead className="bg-[#4A6B82] text-[11px] font-bold text-white uppercase tracking-wider border-b-2 border-[#256C5E]">
      {children}
    </thead>
  );
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-[#E3EBF0]">{children}</tbody>;
}

export function Th({ children, className = '' }) {
  return (
    <th className={`px-5 py-3.5 whitespace-nowrap ${className}`}>{children}</th>
  );
}

export function Td({ children, className = '' }) {
  return (
    <td className={`px-5 py-3.5 text-[var(--text-primary)] ${className}`}>
      {children}
    </td>
  );
}
