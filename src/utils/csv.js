// Minimal CSV serialiser for the chart "Table" view.
// String cells starting with = + - @ are prefixed with ' so spreadsheets don't execute them
// (CSV/formula injection: chart labels come from an LLM).
const escapeCell = (value) => {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (headers, rows) =>
  [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
