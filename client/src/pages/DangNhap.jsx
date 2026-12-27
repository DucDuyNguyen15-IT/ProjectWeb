import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { PageShell } from '../components/layout.jsx'
import { PasswordField, TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
import { ART } from '../components/art.js'
import { ActionButton, CARD } from '../components/ui.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME } from '../auth/roles.js'

// Giới hạn theo docs/api/01-auth.md: email 3–254 ký tự, có @; mật khẩu 1–128 ký tự.
function validate({ email, password }) {
  const errors = {}
  const e = email.trim()
  if (!e) errors.email = 'Nhập e-mail.'
  else if (e.length < 3 || e.length > 254 || !e.includes('@')) errors.email = 'E-mail cần 3–254 ký tự và có @.'
  if (!password) errors.password = 'Nhập mật khẩu.'
  else if (password.length > 128) errors.password = 'Mật khẩu tối đa 128 ký tự.'
  return errors
}

export default function DangNhap() {
  const { user, expired, login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { errors, formError, submitting, submit } = useFormErrors({ email, password }, validate)

  // Đã đăng nhập (kể cả ngay sau khi login xong): về trang đang mở dở, hoặc trang chủ của vai trò.
  if (user) {
    const from = location.state?.from
    return <Navigate to={from ? `${from.pathname}${from.search}` : ROLE_HOME[user.role]} replace />
  }

  function onSubmit(e) {
    e.preventDefault()
    submit(() => login(email.trim(), password))
  }

  return (
    <PageShell title="Đăng nhập">
      <div className="flex flex-1 items-center justify-center px-4 py-8 md:px-8 md:py-12">
        <div className={`${CARD} w-full max-w-md overflow-hidden xl:grid xl:max-w-4xl xl:grid-cols-2`}>
          {/* Khung thương hiệu chỉ hiện từ xl; điện thoại chỉ tập trung vào form. */}
          <div
            aria-hidden="true"
            className="hero hidden flex-col items-center justify-center gap-6 p-12 text-center text-paper xl:flex"
          >
            <img src={ART.poster} alt="" className="login-art" />
            <p className="font-serif text-3xl text-paper">
              Grad<em className="text-gold-light">Studio</em>
            </p>
          </div>
          <div className="flex flex-col justify-center gap-6 p-6 md:p-8 xl:p-12">
            <h1 className="text-3xl xl:text-4xl">Đăng nhập</h1>
            <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
              {expired && !formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-danger/30 bg-danger-soft p-3 font-semibold text-danger"
                >
                  Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Vui lòng đăng nhập lại.
                </p>
              )}
              {formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-danger/30 bg-danger-soft p-3 font-semibold text-danger"
                >
                  {formError}
                </p>
              )}
              <TextField
                id="email"
                label="E-mail"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
              />
              <PasswordField
                id="password"
                label="Mật khẩu"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
              />
              <ActionButton type="submit" variant="primary" busy={submitting} full>
                {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
              </ActionButton>
            </form>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
