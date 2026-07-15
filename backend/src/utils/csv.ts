// Minimal, dependency-free CSV serializer with proper quoting.
export function toCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: (keyof T)[],
): string {
  const escape = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    const s = String(val);
    if (/[",\n\r]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };
  const header = columns.map((c) => escape(String(c))).join(',');
  const lines = rows.map((row) => columns.map((c) => escape(row[c])).join(','));
  // Prepend BOM so Excel opens UTF-8 correctly.
  return '﻿' + [header, ...lines].join('\r\n');
}
