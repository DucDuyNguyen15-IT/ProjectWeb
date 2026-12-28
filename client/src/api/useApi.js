import { useCallback, useEffect, useRef, useState } from 'react'
import { useRequest } from '../auth/AuthContext.jsx'

// Đọc dữ liệu cho một màn: { data, error, loading, reload, refresh, setData }.
// Mỗi lần tải gửi đúng một request; AbortController hủy lần chạy cũ khi đổi path, unmount
// hoặc lần chạy thừa của StrictMode. reload() tải lại không reload trang.
// refresh() tải lại ngầm: màn giữ nguyên dữ liệu và chữ đang gõ cho tới khi có bản mới; lỗi thì bỏ qua.
// setData(next hoặc hàm data => next): cập nhật màn theo câu trả lời của API sau một hành động, không cần tải lại.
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
  const latest = useRef(null)
  useEffect(() => () => latest.current?.abort(), [key])
  const refresh = useCallback(() => {
    if (!key) return
    latest.current?.abort()
    const ac = new AbortController()
    latest.current = ac
    request(path, { signal: ac.signal })
      .then((data) => setState({ key, data, error: null }))
      .catch(() => {})
  }, [key, path, request])
  const setData = useCallback(
    (next) => setState((s) => ({ ...s, data: typeof next === 'function' ? next(s.data) : next })),
    [],
  )
  return { data: state.data, error: loading ? null : state.error, loading, reload, refresh, setData }
}
