import { useCallback, useEffect, useState } from 'react'
import { useRequest } from '../auth/AuthContext.jsx'

// Đọc dữ liệu cho một màn: { data, error, loading, reload, setData }.
// Mỗi lần tải gửi đúng một request; AbortController hủy lần chạy cũ khi đổi path, unmount
// hoặc lần chạy thừa của StrictMode. reload() tải lại không reload trang.
// setData(next): cập nhật màn theo câu trả lời của API sau một hành động, không cần tải lại.
// path = null → chưa tải (vd. chờ id).
export function useApi(path) {
  const request = useRequest()
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!path) return
    const ac = new AbortController()
    setState((s) => ({ ...s, error: null, loading: true }))
    request(path, { signal: ac.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((e) => {
        if (e.name !== 'AbortError') setState({ data: null, error: e, loading: false })
      })
    return () => ac.abort()
  }, [path, attempt, request])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const setData = useCallback((data) => setState((s) => ({ ...s, data })), [])
  return { ...state, reload, setData }
}
