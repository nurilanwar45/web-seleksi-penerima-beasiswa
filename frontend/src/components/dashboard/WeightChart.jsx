export default function WeightChart({ criteria = [] }) {
  if (!criteria.length) return null;

  const maxWeight = Math.max(...criteria.map((c) => c.weight || 0), 1);

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-5 animate-enter-delay-1">
      <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
        Komposisi Bobot Kriteria
      </h3>
      <div className="space-y-3">
        {criteria.map((item, idx) => {
          const pct = ((item.weight || 0) / maxWeight) * 100;
          return (
            <div key={item.id || idx}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-700 truncate max-w-[70%]">
                  {item.code ? `${item.code} · ` : ''}
                  {item.name}
                </span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {item.weight}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--primary)] animate-bar-grow"
                  style={{
                    width: `${pct}%`,
                    animationDelay: `${idx * 60}ms`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
