/**
 * Tiny CSV writer for admin exports.
 * columns: [{ key, label } | { label, value(row) }] — `value` wins over `key`.
 */
function cell(value) {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(columns, rows = []) {
  const header = columns.map((c) => cell(c.label)).join(',');
  const body = rows.map((row) =>
    columns
      .map((c) => cell(typeof c.value === 'function' ? c.value(row) : row[c.key]))
      .join(',')
  );
  return [header, ...body].join('\r\n');
}

export function downloadCsv(filename, csv) {
  // The BOM keeps Excel from mangling ñ and other Filipino characters.
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function csvFilename(prefix) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `fixitph-${prefix}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.csv`;
}
