import { formatNumber } from '../../utils/formatters';

export default function PrintReport({ run, userName = 'Admin' }) {
  if (!run) return null;

  const config = run.configuration_snapshot || {};
  const criteriaEntries = Object.entries(config.criteria || {});
  const inputRows = run.input_snapshot || [];
  const details = run.calculation_details || {};
  const normalizedMatrix = details.normalized_matrix || {};
  const scores = details.scores || {};
  const results = run.results || [];

  const printedAt = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const calculatedAt = run.calculated_at
    ? new Date(run.calculated_at).toLocaleString('id-ID')
    : '-';

  return (
    <div className="hidden print:block bg-white text-gray-900 text-[11px] leading-snug">
      {/* Kop Laporan */}
      <div className="flex items-start justify-between border-b-2 border-[#182E40] pb-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#182E40] text-[#DFBC73] flex items-center justify-center font-bold text-lg">
            b.
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#256C5E]">
              Sistem Pendukung Keputusan Beasiswa
            </p>
            <h1 className="text-lg font-bold text-[#182E40] leading-tight">
              Laporan Hasil Seleksi Penerima Beasiswa
            </h1>
            <p className="text-[11px] text-gray-600">
              Metode Simple Additive Weighting (SAW) &middot; Kelompok 1
            </p>
          </div>
        </div>

        <table className="text-[10px] text-right border-collapse">
          <tbody>
            <tr>
              <td className="text-gray-500 pr-2">Tanggal Cetak:</td>
              <td className="font-semibold">{printedAt}</td>
            </tr>
            <tr>
              <td className="text-gray-500 pr-2">Waktu Hitung:</td>
              <td className="font-semibold">{calculatedAt}</td>
            </tr>
            <tr>
              <td className="text-gray-500 pr-2">Kuota Penerima:</td>
              <td className="font-semibold">{run.quota_snapshot} orang</td>
            </tr>
            <tr>
              <td className="text-gray-500 pr-2">Total Kandidat:</td>
              <td className="font-semibold">{results.length} mahasiswa</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bagian 1: Peringkat & Rekomendasi */}
      <section className="mb-5 break-inside-avoid">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#182E40] mb-2">
          1. Hasil Perankingan &amp; Status Kelayakan
        </h2>
        <table className="w-full border-collapse border border-gray-300 text-[11px]">
          <thead>
            <tr className="bg-[#182E40] text-white text-left">
              <th className="border border-gray-300 px-2.5 py-1.5 text-center w-14">Peringkat</th>
              <th className="border border-gray-300 px-2.5 py-1.5">NIM</th>
              <th className="border border-gray-300 px-2.5 py-1.5">Nama Mahasiswa</th>
              <th className="border border-gray-300 px-2.5 py-1.5">Program Studi</th>
              <th className="border border-gray-300 px-2.5 py-1.5 text-right">Skor Akhir (V<sub>i</sub>)</th>
              <th className="border border-gray-300 px-2.5 py-1.5 text-right">Persentase</th>
              <th className="border border-gray-300 px-2.5 py-1.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {results.map((item) => {
              const id = item.student_identity_snapshot || {};
              const score = Number(item.score) || 0;
              const isRec = item.recommendation_status === 'Direkomendasikan';
              return (
                <tr
                  key={item.id || item.application_id}
                  className={isRec ? 'bg-[#F0F7F4]' : 'bg-white'}
                >
                  <td className="border border-gray-300 px-2.5 py-1.5 text-center font-bold">
                    #{item.rank}
                  </td>
                  <td className="border border-gray-300 px-2.5 py-1.5 font-mono">
                    {id.nim || '-'}
                  </td>
                  <td className="border border-gray-300 px-2.5 py-1.5 font-semibold">
                    {id.name || '-'}
                  </td>
                  <td className="border border-gray-300 px-2.5 py-1.5">
                    {id.study_program || '-'}
                  </td>
                  <td className="border border-gray-300 px-2.5 py-1.5 text-right font-mono font-bold">
                    {score.toFixed(4)}
                  </td>
                  <td className="border border-gray-300 px-2.5 py-1.5 text-right font-mono">
                    {(score * 100).toFixed(2)}%
                  </td>
                  <td className="border border-gray-300 px-2.5 py-1.5 font-semibold">
                    {item.recommendation_status}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Bagian 2: Kriteria & Bobot */}
      <section className="mb-5 break-inside-avoid">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#182E40] mb-2">
          2. Kriteria &amp; Bobot Penilaian (W<sub>j</sub>)
        </h2>
        <table className="w-full border-collapse border border-gray-300 text-[11px]">
          <thead>
            <tr className="bg-[#4A6B82] text-white text-left">
              <th className="border border-gray-300 px-2.5 py-1.5 w-16">Kode</th>
              <th className="border border-gray-300 px-2.5 py-1.5">Nama Kriteria</th>
              <th className="border border-gray-300 px-2.5 py-1.5">Satuan</th>
              <th className="border border-gray-300 px-2.5 py-1.5 text-center">Atribut</th>
              <th className="border border-gray-300 px-2.5 py-1.5 text-right">Bobot (%)</th>
              <th className="border border-gray-300 px-2.5 py-1.5 text-right">Bobot (w<sub>j</sub>)</th>
            </tr>
          </thead>
          <tbody>
            {criteriaEntries.map(([cId, c]) => (
              <tr key={cId}>
                <td className="border border-gray-300 px-2.5 py-1 font-mono font-bold">
                  {c.code}
                </td>
                <td className="border border-gray-300 px-2.5 py-1">{c.name}</td>
                <td className="border border-gray-300 px-2.5 py-1 text-gray-600">
                  {c.unit || '-'}
                </td>
                <td className="border border-gray-300 px-2.5 py-1 text-center uppercase">
                  {c.type}
                </td>
                <td className="border border-gray-300 px-2.5 py-1 text-right font-mono">
                  {Number(c.weight_percent).toFixed(0)}%
                </td>
                <td className="border border-gray-300 px-2.5 py-1 text-right font-mono">
                  {(Number(c.weight_percent) / 100).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Bagian 3: Matriks Awal (X) */}
      <section className="mb-5 break-inside-avoid">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#182E40] mb-2">
          3. Matriks Keputusan Awal (X)
        </h2>
        <table className="w-full border-collapse border border-gray-300 text-[10px]">
          <thead>
            <tr className="bg-[#4A6B82] text-white">
              <th className="border border-gray-300 px-2 py-1.5 text-left">Mahasiswa</th>
              {criteriaEntries.map(([cId, c]) => (
                <th key={cId} className="border border-gray-300 px-2 py-1.5 text-right">
                  {c.code}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {inputRows.map((row) => (
              <tr key={row.application_id}>
                <td className="border border-gray-300 px-2 py-1 font-medium">
                  {row.student?.name}{' '}
                  <span className="font-mono text-gray-500">({row.student?.nim})</span>
                </td>
                {criteriaEntries.map(([cId]) => {
                  const rawVal = Number(row.values?.[cId] ?? 0);
                  return (
                    <td key={cId} className="border border-gray-300 px-2 py-1 text-right font-mono">
                      {formatNumber(rawVal, rawVal % 1 !== 0 ? 2 : 0)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Bagian 4: Normalisasi (R) */}
      <section className="mb-5 break-inside-avoid">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#182E40] mb-2">
          4. Matriks Ternormalisasi (R)
        </h2>
        <table className="w-full border-collapse border border-gray-300 text-[10px]">
          <thead>
            <tr className="bg-[#4A6B82] text-white">
              <th className="border border-gray-300 px-2 py-1.5 text-left">Mahasiswa</th>
              {criteriaEntries.map(([cId, c]) => (
                <th key={cId} className="border border-gray-300 px-2 py-1.5 text-right">
                  r<sub>{c.code}</sub>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {inputRows.map((row) => (
              <tr key={row.application_id}>
                <td className="border border-gray-300 px-2 py-1 font-medium">
                  {row.student?.name}
                </td>
                {criteriaEntries.map(([cId]) => {
                  const rVal = Number(normalizedMatrix[row.application_id]?.[cId] ?? 0);
                  return (
                    <td key={cId} className="border border-gray-300 px-2 py-1 text-right font-mono">
                      {rVal.toFixed(4)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Bagian 5: Kontribusi Terbobot & Total V_i */}
      <section className="mb-8 break-inside-avoid">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#182E40] mb-2">
          5. Kontribusi Terbobot (w<sub>j</sub> &times; r<sub>ij</sub>) &amp; Total Skor (V<sub>i</sub>)
        </h2>
        <table className="w-full border-collapse border border-gray-300 text-[10px]">
          <thead>
            <tr className="bg-[#4A6B82] text-white">
              <th className="border border-gray-300 px-2 py-1.5 text-left">Mahasiswa</th>
              {criteriaEntries.map(([cId, c]) => (
                <th key={cId} className="border border-gray-300 px-2 py-1.5 text-right">
                  {c.code} ({Number(c.weight_percent).toFixed(0)}%)
                </th>
              ))}
              <th className="border border-gray-300 px-2 py-1.5 text-right bg-[#256C5E]">
                Total V<sub>i</sub>
              </th>
            </tr>
          </thead>
          <tbody>
            {inputRows.map((row) => {
              const totalVi = Number(scores[row.application_id] ?? 0);
              return (
                <tr key={row.application_id}>
                  <td className="border border-gray-300 px-2 py-1 font-medium">
                    {row.student?.name}
                  </td>
                  {criteriaEntries.map(([cId, c]) => {
                    const rVal = Number(normalizedMatrix[row.application_id]?.[cId] ?? 0);
                    const contrib = (Number(c.weight_percent) / 100) * rVal;
                    return (
                      <td key={cId} className="border border-gray-300 px-2 py-1 text-right font-mono">
                        {contrib.toFixed(4)}
                      </td>
                    );
                  })}
                  <td className="border border-gray-300 px-2 py-1 text-right font-mono font-bold bg-[#FCF8EB]">
                    {totalVi.toFixed(4)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Pengesahan */}
      <div className="flex justify-end pt-4 break-inside-avoid">
        <div className="text-center w-56">
          <p className="text-[10px] text-gray-600">{printedAt}</p>
          <p className="text-[11px] font-semibold text-[#182E40] mt-0.5">
            Penanggung Jawab Seleksi
          </p>
          <div className="h-14" />
          <p className="text-[11px] font-bold border-t border-gray-400 pt-1">
            {userName || 'Admin Seleksi'}
          </p>
        </div>
      </div>
    </div>
  );
}
