import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { apiFetch } from '../api/client.js'

// User và token sống trong một context duy nhất, đọc qua useAuth(). Token lưu ở localStorage để
// reload vẫn còn phiên; vai trò chỉ lấy từ user do API trả về (01-auth.md).
const TOKEN_KEY = 'gradstudio.token'
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(null)
  // checking: đang hỏi GET /api/auth/me · error: hỏi không được (500, mất mạng) · ready
  const [status, setStatus] = useState(() => (localStorage.getItem(TOKEN_KEY) ? 'checking' : 'ready'))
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

  const logout = useCallback(({ expired = false } = {}) => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
    setError(null)
    setStatus('ready')
    setSignedOut(!expired)
    setExpired(expired)
  }, [])

  // Mở app có sẵn token: hỏi /me đúng một lần (AbortController hủy lần chạy thừa của StrictMode).
  useEffect(() => {
    if (!token || user) return
    const ac = new AbortController()
    apiFetch('/api/auth/me', { token, signal: ac.signal })
      .then((data) => {
        setUser(data.user)
        setStatus('ready')
      })
      .catch((e) => {
        if (e.name === 'AbortError') return
        if (e.status === 401) logout({ expired: true })
        else {
          setError(e)
          setStatus('error')
        }
      })
    return () => ac.abort()
  }, [token, user, attempt, logout])

  // Đăng nhập và đăng ký cùng trả {token, user}: mở phiên giống nhau.
  const open = useCallback(async (path, body, token) => {
    const data = await apiFetch(path, { method: 'POST', body, token })
    localStorage.setItem(TOKEN_KEY, data.token)
    setToken(data.token)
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
  // Đổi mật khẩu làm token cũ hết dùng được: phiên này nhận ngay token mới.
  const changePassword = useCallback(
    async (body) => {
      try {
        await open('/api/auth/password', body, token)
      } catch (e) {
        if (e.status === 401) logout({ expired: true })
        throw e
      }
    },
    [open, token, logout],
  )

  const retry = useCallback(() => {
    setStatus('checking')
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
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
      retry,
    }),
    [
      user,
      token,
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

// Gọi API kèm token của phiên hiện tại; 401 khi đang có token nghĩa là phiên hết hạn → đăng xuất.
export function useRequest() {
  const { token, logout } = useAuth()
  return useCallback(
    async (path, options = {}) => {
      try {
        return await apiFetch(path, { ...options, token })
      } catch (e) {
        if (e.status === 401 && token) logout({ expired: true })
        throw e
      }
    },
    [token, logout],
  )
}
