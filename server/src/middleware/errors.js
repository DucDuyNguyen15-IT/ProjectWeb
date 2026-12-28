// One error shape for the whole app (docs/api/README.md) and the one error handler. No stack trace ever leaves the server.
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const unauthenticated = (message = 'Bạn cần đăng nhập.') => new ApiError(401, 'UNAUTHENTICATED', message);
export const forbidden = (message = 'Bạn không có quyền xem mục này.') => new ApiError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Không tìm thấy.') => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (message) => new ApiError(409, 'CONFLICT', message);
export const validation = (fields) => new ApiError(400, 'VALIDATION', 'Dữ liệu chưa hợp lệ.', fields);

// Throws 400 when at least one field is wrong; call after collecting every field's message.
export function throwIfInvalid(fields) {
  if (Object.keys(fields).length) throw validation(fields);
}

export function notFoundRoute(req, res, next) {
  next(notFound('Không có đường dẫn này.'));
}

export function errorHandler(err, req, res, next) {
  // The answer has already started: only Express can close the connection now.
  if (res.headersSent) return next(err);
  let e = err;
  if (!(e instanceof ApiError)) {
    if (err.type === 'entity.parse.failed') e = validation({ body: 'Body không phải JSON hợp lệ.' });
    else if (err.type === 'entity.too.large')
      e = new ApiError(413, 'VALIDATION', 'Body quá lớn.', { body: 'Body quá lớn.' });
    // PostgreSQL text cannot hold a NUL character (\u0000): bad input, wherever it was sent.
    else if (err.code === '22021' || err.code === '22P05') e = validation({ body: 'Dữ liệu có ký tự không hợp lệ.' });
    else {
      console.error(err);
      e = new ApiError(500, 'SERVER_ERROR', 'Máy chủ đang gặp sự cố. Thử lại sau.');
    }
  }
  res.status(e.status).json({ error: { code: e.code, message: e.message, ...(e.fields ? { fields: e.fields } : {}) } });
}
