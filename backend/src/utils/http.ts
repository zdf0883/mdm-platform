import { Response } from 'express';

// Standard API response envelope helpers.

export function ok<T>(res: Response, data: T, message = 'success'): Response {
  return res.json({ code: 0, message, data });
}

export function created<T>(res: Response, data: T, message = 'created'): Response {
  return res.status(201).json({ code: 0, message, data });
}

export function fail(
  res: Response,
  status: number,
  message: string,
  code = status,
): Response {
  return res.status(status).json({ code, message, data: null });
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export function paginate(query: Record<string, unknown>): {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
} {
  const page = Math.max(1, parseInt(String(query.page ?? '1'), 10) || 1);
  const pageSize = Math.min(
    500,
    Math.max(1, parseInt(String(query.pageSize ?? '20'), 10) || 20),
  );
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

// BigInt is not JSON-serializable by default; convert recursively.
export function serialize<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === 'bigint' ? Number(v) : v,
    ),
  );
}
