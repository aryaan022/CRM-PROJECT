export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public details: any;

  constructor(statusCode: number, code: string, message: string, details: any = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
