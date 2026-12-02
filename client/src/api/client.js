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
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')
  }

  const data = await res.json().catch(() => null)
  if (res.ok) return data
  const err = data?.error
  throw new ApiError(res.status, err?.code ?? 'SERVER_ERROR', err?.message ?? `Máy chủ trả lỗi ${res.status}.`, err?.fields)
}
