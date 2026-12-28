// Nơi duy nhất gọi fetch. Chỉ đường dẫn tương đối /api/...: Vite (dev, preview) và server chấm
// chuyển /api tới mock ở PA#3, tới Express ở PA#4. Dạng lỗi: docs/api/README.md.
// Phiên nằm trong cookie HttpOnly, trình duyệt tự gửi kèm (01-auth.md): ở đây không có token nào.
// Access token hết hạn sau 15 phút: gặp 401 thì đổi cookie mới một lần rồi gửi lại, màn đang mở không biết gì.

export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

const networkError = () => new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')

async function toError(res) {
  const err = (await res.json().catch(() => null))?.error
  return new ApiError(
    res.status,
    err?.code ?? 'SERVER_ERROR',
    err?.message ?? `Máy chủ trả lỗi ${res.status}.`,
    err?.fields,
  )
}

async function send(path, init) {
  try {
    return await fetch(path, init)
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw networkError()
  }
}

let refreshing = null
/**
 * Đổi refresh token lấy cookie mới. true: phiên còn · false: phải đăng nhập lại · mất mạng hoặc lỗi server: ném ApiError.
 * Mỗi refresh token dùng một lần, nên các request cùng tab chung một lần đổi, các tab thì chờ nhau (navigator.locks).
 */
export function refreshSession() {
  const run = async () => {
    const res = await send('/api/auth/refresh', { method: 'POST' })
    if (res.ok) return true
    if (res.status === 401) return false
    throw await toError(res)
  }
  refreshing ??= (navigator.locks ? navigator.locks.request('gradstudio.refresh', run) : run()).finally(() => {
    refreshing = null
  })
  return refreshing
}

async function request(path, init) {
  if (!path.startsWith('/api/')) throw new Error(`Chỉ nhận đường dẫn /api/...: ${path}`)
  let res = await send(path, init)
  // 401 của đăng nhập là sai mật khẩu, không phải hết phiên.
  if (res.status === 401 && path !== '/api/auth/login' && (await refreshSession())) res = await send(path, init)
  if (!res.ok) throw await toError(res)
  return res
}

/** withStatus: trả { status, data }, cho nơi cần phân biệt 200 với 201 (thanh toán, 06-payments.md). */
export async function apiFetch(path, { method = 'GET', body, signal, withStatus = false } = {}) {
  const headers = { Accept: 'application/json' }
  // FormData (upload ảnh preview, 08-jobs.md): để trình duyệt tự đặt multipart/form-data kèm boundary.
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const res = await request(path, {
    method,
    headers,
    body: body === undefined || isForm ? body : JSON.stringify(body),
    signal,
  })
  const data = await res.json().catch(() => null)
  return withStatus ? { status: res.status, data } : data
}

// Ảnh preview cần đăng nhập (11-files.md): tải bằng fetch rồi trả Blob, để biết ảnh lỗi vì sao (hết phiên, mất mạng).
export const apiBlob = async (path, { signal } = {}) => (await request(path, { signal })).blob()
