export type ToolResultEnvelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };

export function ok<T>(data: T): ToolResultEnvelope<T> {
  return { ok: true, data };
}

export function fail(code: string, message: string): ToolResultEnvelope<never> {
  return { ok: false, error: { code, message } };
}
