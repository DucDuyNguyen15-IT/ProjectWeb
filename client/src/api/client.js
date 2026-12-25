// Nơi duy nhất gọi fetch. Chỉ đường dẫn tương đối /api/...: Vite (dev, preview) và server chấm
// chuyển /api tới mock ở PA#3, tới Express ở PA#4. Dạng lỗi: docs/api/README.md.

export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export async function apiFetch(path, { method = 'GET', body, token, signal } = {}) {
  if (!path.startsWith('/api/')) throw new Error(`apiFetch chỉ nhận đường dẫn /api/...: ${path}`)
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  // FormData (upload ảnh preview, 08-jobs.md): để trình duyệt tự đặt multipart/form-data kèm boundary.
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
      signal,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')
  }

  const data = await res.json().catch(() => null)
  if (res.ok) return data
  const err = data?.error
  throw new ApiError(
    res.status,
    err?.code ?? 'SERVER_ERROR',
    err?.message ?? `Máy chủ trả lỗi ${res.status}.`,
    err?.fields,
  )
}

// Ảnh preview cần token (11-files.md): <img> không gửi được Authorization, nên tải bằng fetch rồi trả Blob.
// Lỗi vẫn là JSON theo dạng lỗi chung → ApiError như apiFetch.
export async function apiBlob(path, { token, signal } = {}) {
  if (!path.startsWith('/api/')) throw new Error(`apiBlob chỉ nhận đường dẫn /api/...: ${path}`)
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  let res
  try {
    res = await fetch(path, { headers, signal })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')
  }
  if (res.ok) return res.blob()
  const err = (await res.json().catch(() => null))?.error
  throw new ApiError(
    res.status,
    err?.code ?? 'SERVER_ERROR',
    err?.message ?? `Máy chủ trả lỗi ${res.status}.`,
    err?.fields,
  )
}
