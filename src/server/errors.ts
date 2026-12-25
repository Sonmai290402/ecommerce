export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export function fail(status: number, code: string, message: string): never {
  throw new ApiError(status, code, message);
}
export function invalid(message: string): never {
  return fail(400, "INVALID_INPUT", message);
}
export function missing(): never {
  return fail(404, "NOT_FOUND", "Không tìm thấy dữ liệu.");
}
export function forbidden(): never {
  return fail(403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này.");
}
