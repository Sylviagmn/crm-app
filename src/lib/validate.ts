// Tiny, dependency-free request-body validation helpers.
// Returns trimmed values or throws ValidationError (caught by routes → 400).

export class ValidationError extends Error {}

export function str(value: unknown, field: string, { required = false, max = 1000 } = {}): string | null {
  if (value === undefined || value === null || value === "") {
    if (required) throw new ValidationError(`${field} is required`);
    return null;
  }
  if (typeof value !== "string") throw new ValidationError(`${field} must be a string`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ValidationError(`${field} is required`);
  if (trimmed.length > max) throw new ValidationError(`${field} is too long`);
  return trimmed || null;
}

export function email(value: unknown, field = "email"): string | null {
  const s = str(value, field, { max: 254 });
  if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) {
    throw new ValidationError(`${field} is invalid`);
  }
  return s ? s.toLowerCase() : null;
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string, fallback?: T): T {
  if ((value === undefined || value === null || value === "") && fallback !== undefined) return fallback;
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  if (fallback !== undefined) return fallback;
  throw new ValidationError(`${field} is invalid`);
}

export function num(value: unknown, field: string): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(n)) throw new ValidationError(`${field} must be a number`);
  return n;
}
