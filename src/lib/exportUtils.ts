import type { Preset } from './presets';

export const toJson = (data: unknown): string => JSON.stringify(data, null, 2);

function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = Array.isArray(value)
    ? value.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join('; ')
    : typeof value === 'object'
      ? JSON.stringify(value)
      : String(value);
  // A leading = + - or @ would run as a formula in a spreadsheet. Real numbers are left alone.
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Line items and action items become rows, with the shared fields repeated on each one. */
export function toCsv(preset: Preset, data: Record<string, unknown>): string {
  const { [preset.rowsKey ?? '']: nested, ...shared } = data;
  const rows =
    Array.isArray(nested) && nested.length > 0
      ? nested.map((row) => ({ ...shared, ...(row as Record<string, unknown>) }))
      : [shared];
  const columns = Object.keys(rows[0] ?? {});
  return [columns.join(','), ...rows.map((row) => columns.map((c) => cell((row as Record<string, unknown>)[c])).join(','))].join('\r\n');
}

export function download(name: string, type: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
