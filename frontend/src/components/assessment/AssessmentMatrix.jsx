import AssessmentInput from './AssessmentInput';

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}

export default function AssessmentMatrix({
  rows = [],
  criteria = [],
  valuesMap = {},
  errorsMap = {},
  readOnly = false,
  onCellChange,
}) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-[#D4DFE6] bg-white shadow-[0_10px_28px_rgba(24,46,64,0.06)] animate-enter">
      <table className="w-full text-sm text-left border-collapse">
        <thead className="bg-[#4A6B82] text-xs font-medium text-white border-b-2 border-[#256C5E]">
          <tr>
            <th className="sticky left-0 z-20 bg-[#4A6B82] px-5 py-3.5 min-w-[230px] border-r border-white/15 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.12)]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white">
                Mahasiswa Peserta
              </span>
            </th>
            {criteria.map((c) => {
              const accent =
                c.type === 'cost' ? 'var(--accent)' : '#5EEAD4';
              return (
                <th
                  key={c.id}
                  className="px-3.5 py-3.5 min-w-[155px] align-top border-t-[3px]"
                  style={{ borderTopColor: accent }}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-white/15 border border-white/20 text-[#FBE3A4]">
                      {c.code}
                    </span>
                    <span className="text-white font-bold text-xs">
                      {c.name}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-100/85 font-normal mt-1">
                    {c.unit || ''} &middot;{' '}
                    <span
                      className={
                        c.type === 'cost'
                          ? 'text-[#FBE3A4] font-semibold'
                          : 'text-[#A7F3D0] font-semibold'
                      }
                    >
                      {c.type === 'cost' ? 'Cost' : 'Benefit'}
                    </span>
                  </p>
                </th>
              );
            })}
            <th className="px-4 py-3.5 min-w-[160px] align-top">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white">
                Pembaruan Terakhir
              </span>
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#E3EBF0]">
          {rows.map((row, idx) => {
            const filledCount = criteria.filter((c) => {
              const v = valuesMap[`${row.application_id}:${c.id}`];
              return v !== '' && v !== null && v !== undefined;
            }).length;
            const isComplete =
              criteria.length > 0 && filledCount >= criteria.length;

            const isEven = idx % 2 === 1;
            const rowBgClass = isEven
              ? 'bg-[#F7FAFC] hover:bg-[#EDF4F7]'
              : 'bg-white hover:bg-[#EDF4F7]';
            const stickyBgClass = isEven
              ? 'bg-[#F7FAFC] group-hover:bg-[#EDF4F7]'
              : 'bg-white group-hover:bg-[#EDF4F7]';

            return (
              <tr
                key={row.application_id}
                className={`group transition-colors ${rowBgClass}`}
              >
                <td
                  className={`sticky left-0 z-10 ${stickyBgClass} px-5 py-3.5 border-r border-[#E3EBF0] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)] align-top transition-colors`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#256C5E] text-white shadow-2xs flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {getInitials(row.student.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--text-primary)] truncate">
                        {row.student.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        <span className="font-mono">{row.student.nim}</span>{' '}
                        &middot; {row.student.study_program}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          isComplete
                            ? 'bg-[var(--card-green)] text-[var(--primary)]'
                            : 'bg-[var(--card-yellow)] text-amber-800'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isComplete ? 'bg-[var(--primary)]' : 'bg-amber-500'
                          }`}
                        />
                        {filledCount}/{criteria.length} terisi
                      </span>
                    </div>
                  </div>
                </td>

                {criteria.map((criterion) => {
                  const cellKey = `${row.application_id}:${criterion.id}`;
                  const val = valuesMap[cellKey] ?? '';
                  const err = errorsMap[cellKey];
                  return (
                    <td key={criterion.id} className="px-3.5 py-3.5 align-top">
                      <AssessmentInput
                        value={val}
                        criterion={criterion}
                        error={err}
                        disabled={readOnly}
                        studentName={row.student.name}
                        onChange={(newVal) =>
                          onCellChange(row.application_id, criterion, newVal)
                        }
                      />
                    </td>
                  );
                })}

                <td className="px-4 py-3.5 text-xs text-gray-500 align-top whitespace-nowrap">
                  {row.last_updated_by ? (
                    <div className="inline-flex flex-col px-2.5 py-1.5 rounded-lg bg-[#F7FAFC] border border-[var(--border)]">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {row.last_updated_by.name}
                      </p>
                      {row.last_updated_at && (
                        <p className="text-[11px] text-gray-400">
                          {new Date(row.last_updated_at).toLocaleString('id-ID')}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-gray-400">Belum ada</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
