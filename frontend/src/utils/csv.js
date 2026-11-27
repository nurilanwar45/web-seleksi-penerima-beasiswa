/**
 * Download data sebagai file CSV
 * @param {Blob|string} data - Data CSV atau Blob
 * @param {string} filename - Nama file
 */
export function downloadCsv(data, filename = 'export.csv') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Konversi array of objects ke CSV string
 * @param {Array<object>} data
 * @param {Array<string>} columns - Header kolom
 * @param {Array<string>} keys - Key dari object
 * @returns {string}
 */
export function arrayToCsv(data, columns, keys) {
  const header = columns.join(',');
  const rows = data.map((item) =>
    keys
      .map((key) => {
        const val = item[key] ?? '';
        const escaped = String(val).replace(/"/g, '""');
        return `"${escaped}"`;
      })
      .join(',')
  );
  return [header, ...rows].join('\n');
}
