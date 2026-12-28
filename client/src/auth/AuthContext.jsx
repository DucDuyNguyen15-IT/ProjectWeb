import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { apiFetch } from '../api/client.js'

// Phiên nằm trong hai cookie HttpOnly do server đặt (01-auth.md): JavaScript không đọc được token.
// Access token hết hạn thì api/client.js tự đổi; 401 tới được đây nghĩa là cả phiên đã hết.
// localStorage chỉ nhớ id người đang đăng nhập, để khách vãng lai không phải hỏi /me và để các tab biết khi phiên đổi.
// Id này không mở được gì; user và vai trò luôn lấy từ API, đọc qua useAuth().
const SESSION_KEY = 'gradstudio.session'
localStorage.removeItem('gradstudio.token') // token của bản trước 28/12/2026
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // session: 0 khi chưa đăng nhập; tăng thêm 1 mỗi lần mở phiên, để màn đang mở tải lại bằng phiên mới.
  const [session, setSession] = useState(() => (localStorage.getItem(SESSION_KEY) ? 1 : 0))
  const [user, setUser] = useState(null)
  // checking: đang hỏi GET /api/auth/me · error: hỏi không được (500, mất mạng) · ready
  const [status, setStatus] = useState(session ? 'checking' : 'ready')
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  // true khi người dùng tự bấm Đăng xuất: route bảo vệ đưa về / thay vì /dang-nhap kèm trang cũ,
  // nếu không lần đăng nhập sau (vai trò khác) sẽ bị đưa về trang của người trước.
  // Cờ chỉ dùng cho đúng lần đăng xuất đó: về tới / thì tắt, để sau đó mở thẳng một route bảo vệ
  // vẫn sang /dang-nhap và nhớ trang đang mở.
  const [signedOut, setSignedOut] = useState(false)
  // expired: phiên bị server từ chối (401) → trang đăng nhập báo lý do; tắt khi đăng nhập lại hoặc tự đăng xuất.
  const [expired, setExpired] = useState(false)
  const { pathname } = useLocation()
  if (signedOut && pathname === '/') setSignedOut(false)

  const close = useCallback((expired) => {
    localStorage.removeItem(SESSION_KEY)
    setSession(0)
    setUser(null)
    setError(null)
    setStatus('ready')
    setSignedOut(!expired)
    setExpired(expired)
  }, [])
  const expire = useCallback(() => close(true), [close])
  // Chỉ server xóa được cookie: gọi không được thì vẫn đang đăng nhập, nơi gọi báo lỗi.
  const logout = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' })
    close(false)
  }, [close])

  // Mở app khi đang có phiên: hỏi /me đúng một lần (AbortController hủy lần chạy thừa của StrictMode).
  useEffect(() => {
    if (!session || user) return
    const ac = new AbortController()
    apiFetch('/api/auth/me', { signal: ac.signal })
      .then((data) => {
        localStorage.setItem(SESSION_KEY, data.user.id)
        setUser(data.user)
        setStatus('ready')
      })
      .catch((e) => {
        if (e.name === 'AbortError') return
        if (e.status === 401) expire()
        else {
          setError(e)
          setStatus('error')
        }
      })
    return () => ac.abort()
  }, [session, user, attempt, expire])

  // Mọi tab chung một cookie. Tab khác đăng xuất thì tab này cũng thoát; đăng nhập người khác thì hỏi lại /me,
  // để không hiện tên người cũ trong khi gửi request bằng phiên của người mới.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== SESSION_KEY && e.key !== null) return
      if (!localStorage.getItem(SESSION_KEY)) return close(false)
      setUser(null)
      setError(null)
      setStatus('checking')
      setSession((n) => n + 1)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [close])

  // Đăng nhập, đăng ký, đặt lại và đổi mật khẩu đều nhận cookie mới và user: mở phiên giống nhau.
  const open = useCallback(async (path, body) => {
    const data = await apiFetch(path, { method: 'POST', body })
    localStorage.setItem(SESSION_KEY, data.user.id)
    setSession((n) => n + 1)
    setUser(data.user)
    setError(null)
    setStatus('ready')
    setSignedOut(false)
    setExpired(false)
  }, [])
  const login = useCallback((email, password) => open('/api/auth/login', { email, password }), [open])
  // Trả verificationToken; null nghĩa là server không yêu cầu mã.
  const requestCode = useCallback(async (email) => {
    const data = await apiFetch('/api/auth/register/code', { method: 'POST', body: { email } })
    return data.verificationToken
  }, [])
  // account: { name, email, password }, thêm { verificationToken, code } khi server yêu cầu mã.
  const register = useCallback((account) => open('/api/auth/register', account), [open])

  // Quên mật khẩu: xin mã rồi đặt mật khẩu mới, đặt xong thì đăng nhập luôn.
  const requestResetCode = useCallback(async (email) => {
    const data = await apiFetch('/api/auth/password/code', { method: 'POST', body: { email } })
    return data.verificationToken
  }, [])
  const resetPassword = useCallback((body) => open('/api/auth/password/reset', body), [open])
  // Đổi mật khẩu làm mọi phiên cũ hết dùng được: phiên này nhận ngay cookie mới.
  const changePassword = useCallback(
    async (body) => {
      try {
        await open('/api/auth/password', body)
      } catch (e) {
        if (e.status === 401) expire()
        throw e
      }
    },
    [open, expire],
  )

  const retry = useCallback(() => {
    setStatus('checking')
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo(
    () => ({
      user,
      session,
      status,
      error,
      signedOut,
      expired,
      login,
      requestCode,
      register,
      requestResetCode,
      resetPassword,
      changePassword,
      logout,
      expire,
      retry,
    }),
    [
      user,
      session,
      status,
      error,
      signedOut,
      expired,
      login,
      requestCode,
      register,
      requestResetCode,
      resetPassword,
      changePassword,
      logout,
      expire,
      retry,
    ],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>')
  return ctx
}

// Gọi API bằng phiên hiện tại; 401 khi đang đăng nhập nghĩa là phiên hết hạn → về trang đăng nhập.
// session đổi thì hàm đổi theo, nên useApi tải lại dữ liệu của phiên mới.
export function useRequest() {
  const { session, expire } = useAuth()
  return useCallback(
    async (path, options = {}) => {
      try {
        return await apiFetch(path, options)
      } catch (e) {
        if (e.status === 401 && session) expire()
        throw e
      }
    },
    [session, expire],
  )
}
