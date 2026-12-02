import { useCallback, useEffect, useState } from 'react'
import { useRequest } from '../auth/AuthContext.jsx'

// Đọc dữ liệu cho một màn: { data, error, loading, reload, setData }.
// Mỗi lần tải gửi đúng một request; AbortController hủy lần chạy cũ khi đổi path, unmount
// hoặc lần chạy thừa của StrictMode. reload() tải lại không reload trang.
// setData(next): cập nhật màn theo câu trả lời của API sau một hành động, không cần tải lại.
// path = null → chưa tải (vd. chờ id).
export function useApi(path) {
  const request = useRequest()
  const [attempt, setAttempt] = useState(0)
  // key: lần tải mà data/error đang ứng với. loading tính ra từ key, nên ngay lần render đầu sau khi
  // path đổi (kể cả từ null) màn đã thấy loading, không bao giờ có loading=false mà data chưa tải.
  const key = path ? `${attempt}:${path}` : null
  const [state, setState] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    if (!key) return
    const ac = new AbortController()
    request(path, { signal: ac.signal })
      .then((data) => setState({ key, data, error: null }))
      .catch((e) => {
        if (e.name !== 'AbortError') setState({ key, data: null, error: e })
      })
    return () => ac.abort()
  }, [key, path, request])

  const loading = Boolean(key) && state.key !== key
  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const setData = useCallback((data) => setState((s) => ({ ...s, data })), [])
  return { data: state.data, error: loading ? null : state.error, loading, reload, setData }
}
