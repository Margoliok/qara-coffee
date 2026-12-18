/** Ошибка, которую понимает приложение: code попадает в ответ как { error: code, ...extra } */
export class AppError extends Error {
  code: string; status: number; extra: Record<string, unknown>;
  constructor(code: string, status = 409, extra: Record<string, unknown> = {}) {
    super(code);
    this.code = code; this.status = status; this.extra = extra;
  }
}
