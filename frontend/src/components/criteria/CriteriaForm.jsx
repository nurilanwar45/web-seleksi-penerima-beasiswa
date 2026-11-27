import DataTable, { THead, TBody, Th, Td } from '../ui/DataTable';
import Tooltip from '../ui/Tooltip';

export default function CriteriaForm({
  criteria = [],
  onChange,
  readOnly = false,
  errors = {},
}) {
  const handleFieldChange = (index, field, value) => {
    const next = criteria.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    onChange(next);
  };

  const formatRange = (item) => {
    const min =
      item.min_value !== null && item.min_value !== undefined
        ? item.min_value
        : '0';
    const max =
      item.max_value !== null && item.max_value !== undefined
        ? item.max_value
        : '∞';
    return item.unit ? item.unit : `${min}–${max}`;
  };

  return (
    <DataTable>
      <THead>
        <tr>
          <Th>Kode</Th>
          <Th>Nama Kriteria</Th>
          <Th>Satuan / Rentang</Th>
          <Th>
            <span className="inline-flex items-center gap-1">
              Jenis
              <Tooltip
                label="Penjelasan Benefit dan Cost"
                content="Benefit: semakin besar semakin diprioritaskan. Cost: semakin kecil semakin diprioritaskan."
              />
            </span>
          </Th>
          <Th>
            <span className="inline-flex items-center gap-1">
              Bobot (%)
              <Tooltip
                label="Aturan Bobot"
                content="Setiap bobot 0–100% dan total seluruh kriteria harus tepat 100% sebelum disimpan."
              />
            </span>
          </Th>
        </tr>
      </THead>
      <TBody>
        {criteria.map((item, idx) => {
          const weightVal = item.weight_percent;
          const weightNum = Number(weightVal);
          const weightInvalid =
            weightVal === '' ||
            isNaN(weightNum) ||
            weightNum < 0 ||
            weightNum > 100;
          const swatchColor =
            item.type === 'cost' ? 'var(--accent)' : 'var(--primary)';
          const barPct = !weightInvalid ? Math.min(weightNum, 100) : 0;

          return (
            <tr
              key={item.id || item.code}
              className="bg-white even:bg-[#F8FBFD] hover:bg-[#EFF5F8] transition-colors"
            >
              <Td>
                <div className="inline-flex items-center gap-2">
                  <span
                    className="w-1.5 h-5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: swatchColor }}
                  />
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[#EDF2F5] text-[var(--sidebar-bg)]">
                    {item.code}
                  </span>
                </div>
              </Td>

              <Td>
                <p className="font-semibold text-[var(--text-primary)]">
                  {item.name}
                </p>
              </Td>

              <Td>
                <span className="inline-block px-2.5 py-1 rounded-md bg-white border border-[var(--border)] text-xs text-gray-600">
                  {formatRange(item)}
                </span>
              </Td>

              <Td>
                <select
                  value={item.type}
                  disabled={readOnly}
                  onChange={(e) =>
                    handleFieldChange(idx, 'type', e.target.value)
                  }
                  aria-label={`Jenis kriteria ${item.name}`}
                  className={`px-3 py-1.5 text-xs font-semibold border rounded-lg disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] ${
                    item.type === 'cost'
                      ? 'bg-[#FFF8E1] border-[#DFBC73] text-amber-900'
                      : 'bg-[#E8F5E9] border-emerald-200 text-[var(--primary)]'
                  }`}
                >
                  <option value="benefit">Benefit</option>
                  <option value="cost">Cost</option>
                </select>
              </Td>

              <Td>
                <div className="flex items-center gap-3">
                  <div className="w-28">
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        disabled={readOnly}
                        value={item.weight_percent}
                        onChange={(e) =>
                          handleFieldChange(idx, 'weight_percent', e.target.value)
                        }
                        aria-label={`Bobot persen ${item.name}`}
                        className={`w-full pr-7 pl-2.5 py-1.5 text-sm font-mono font-semibold border rounded-lg bg-white disabled:bg-gray-100 disabled:text-gray-500 focus:outline-none focus:ring-2 ${
                          weightInvalid || errors[idx]
                            ? 'border-red-400 focus:ring-red-400'
                            : 'border-[var(--border)] focus:ring-[var(--primary)]'
                        }`}
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                        %
                      </span>
                    </div>
                    {weightInvalid && (
                      <p className="text-[11px] text-red-600 mt-1">0–100</p>
                    )}
                  </div>

                  {/* Mini visual bar */}
                  <div className="hidden md:block flex-1 max-w-[90px] h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: swatchColor,
                      }}
                    />
                  </div>
                </div>
              </Td>
            </tr>
          );
        })}
      </TBody>
    </DataTable>
  );
}
