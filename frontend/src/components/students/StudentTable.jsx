import { Edit2, Trash2 } from 'lucide-react';
import DataTable, { THead, TBody, Th, Td } from '../ui/DataTable';
import Badge from '../ui/Badge';

const AVATAR_TONE = 'bg-[#256C5E] text-white shadow-2xs';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';
}

export default function StudentTable({
  students = [],
  assessmentMap = {},
  criteriaCount = 0,
  isAdmin = false,
  onEdit,
  onDelete,
}) {
  return (
    <DataTable className="animate-enter">
      <THead>
        <tr>
          <Th>Mahasiswa</Th>
          <Th>NIM</Th>
          <Th>Program Studi</Th>
          <Th>IPK</Th>
          <Th>Penghasilan Orang Tua</Th>
          <Th>Kelengkapan Nilai</Th>
          <Th className="text-right">Aksi</Th>
        </tr>
      </THead>
      <TBody>
        {students.map((student) => {
          const info = assessmentMap[student.id];
          const ipk = info?.ipk;
          const income = info?.income;
          const filledCount = info?.filledCount ?? 0;
          const isComplete = criteriaCount > 0 && filledCount >= criteriaCount;
          const progressPct =
            criteriaCount > 0
              ? Math.min((filledCount / criteriaCount) * 100, 100)
              : 0;

          const rowBg = 'bg-white even:bg-[#F7FAFC] hover:bg-[#EDF4F7]';

          return (
            <tr
              key={student.id}
              className={`group transition-colors ${rowBg}`}
            >
              <Td>
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${AVATAR_TONE}`}
                  >
                    {getInitials(student.name)}
                  </div>
                  <span className="font-semibold text-[var(--text-primary)] whitespace-nowrap">
                    {student.name}
                  </span>
                </div>
              </Td>

              <Td>
                <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-[#EDF2F5] text-[var(--sidebar-bg)]">
                  {student.nim}
                </span>
              </Td>

              <Td>
                <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-white border border-[var(--border)] text-gray-700">
                  {student.study_program}
                </span>
              </Td>

              <Td>
                {ipk !== null && ipk !== undefined ? (
                  <div className="flex items-center gap-2 min-w-[95px]">
                    <span className="font-mono font-bold text-xs tabular-nums">
                      {Number(ipk).toFixed(2)}
                    </span>
                    <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden max-w-[48px]">
                      <div
                        className="h-full rounded-full bg-[var(--primary)]"
                        style={{
                          width: `${Math.min((Number(ipk) / 4) * 100, 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </Td>

              <Td className="font-mono text-xs tabular-nums">
                {income !== null && income !== undefined
                  ? new Intl.NumberFormat('id-ID', {
                      style: 'currency',
                      currency: 'IDR',
                      maximumFractionDigits: 0,
                    }).format(income)
                  : '-'}
              </Td>

              <Td>
                {criteriaCount === 0 ? (
                  <span className="text-xs text-gray-400">-</span>
                ) : (
                  <div className="flex items-center gap-2.5 min-w-[140px]">
                    <Badge color={isComplete ? 'green' : 'yellow'}>
                      {isComplete ? 'Lengkap' : 'Belum lengkap'} ({filledCount}/{criteriaCount})
                    </Badge>
                    <div className="hidden sm:block w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isComplete ? 'bg-[var(--primary)]' : 'bg-[var(--accent)]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </Td>

              <Td>
                <div className="flex items-center justify-end gap-1.5">
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => onEdit(student)}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-[var(--primary)] hover:bg-white border border-transparent hover:border-[var(--border)] transition-all"
                        aria-label={`Edit ${student.name}`}
                        title="Edit identitas"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(student)}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        aria-label={`Hapus ${student.name}`}
                        title="Hapus mahasiswa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </Td>
            </tr>
          );
        })}
      </TBody>
    </DataTable>
  );
}
