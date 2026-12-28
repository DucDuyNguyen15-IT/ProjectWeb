import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { PageShell } from '../components/layout.jsx'
import { Fold, PasswordField, TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
import { ActionButton, CARD } from '../components/ui.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME } from '../auth/roles.js'

const TABS = [
  { to: '/dang-nhap', label: 'Đăng nhập' },
  { to: '/dang-ky', label: 'Đăng ký' },
]

// Giới hạn theo docs/api/01-auth.md.
function validateSignIn({ email, password }) {
  const errors = {}
  const e = email.trim()
  if (!e) errors.email = 'Nhập e-mail.'
  else if (e.length < 3 || e.length > 254 || !e.includes('@')) errors.email = 'E-mail cần 3–254 ký tự và có @.'
  if (!password) errors.password = 'Nhập mật khẩu.'
  else if (password.length > 128) errors.password = 'Mật khẩu tối đa 128 ký tự.'
  return errors
}

function validateSignUp({ name, email, password }) {
  const errors = {}
  const n = name.trim()
  const e = email.trim()
  if (n.length < 2 || n.length > 100) errors.name = 'Họ tên từ 2 đến 100 ký tự.'
  if (!e) errors.email = 'Nhập e-mail.'
  else if (e.length < 3 || e.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(e))
    errors.email = 'E-mail chưa đúng dạng (vd. ten@gmail.com).'
  if (password.length < 8 || password.length > 128) errors.password = 'Mật khẩu từ 8 đến 128 ký tự.'
  return errors
}

/** /dang-nhap và /dang-ky: một thẻ hai tab. Hai route dùng chung component này nên đổi tab
 *  không dựng lại form: e-mail đã gõ còn nguyên, ô Họ tên mở ra ngay trong thẻ. */
export default function DangNhap() {
  const { user, expired, login, register } = useAuth()
  const location = useLocation()
  const signUp = location.pathname === '/dang-ky'
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))
  // Mỗi tab giữ lỗi riêng: lỗi đăng nhập không hiện sang tab đăng ký.
  const signInForm = useFormErrors(values, validateSignIn)
  const signUpForm = useFormErrors(values, validateSignUp)
  const { errors, formError, submitting, submit } = signUp ? signUpForm : signInForm

  // Đã đăng nhập (kể cả ngay sau khi gửi form xong): về trang đang mở dở, hoặc trang chủ của vai trò.
  if (user) {
    const from = location.state?.from
    return <Navigate to={from ? `${from.pathname}${from.search}` : ROLE_HOME[user.role]} replace />
  }

  const email = values.email.trim()
  // 409 e-mail trùng → hiện dưới ô E-mail; sửa e-mail rồi thì câu lỗi về e-mail cũ không còn đúng nữa.
  const aboutEmail = signUp && formError?.startsWith('E-mail ')
  const taken =
    aboutEmail && formError.includes(` ${email.toLowerCase()} `) ? `${formError} Chuyển sang tab Đăng nhập.` : null
  const alert = aboutEmail
    ? null
    : (formError ??
      (expired && !signUp ? 'Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Vui lòng đăng nhập lại.' : null))

  function onSubmit(e) {
    e.preventDefault()
    submit(() => (signUp ? register(values.name.trim(), email, values.password) : login(email, values.password)))
  }

  const title = signUp ? 'Đăng ký' : 'Đăng nhập'
  return (
    <PageShell title={title}>
      <div className="flex flex-1 flex-col items-center gap-6 px-4 py-8 md:py-16">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="text-3xl">{title}</h1>
          <p className="text-muted">
            {signUp ? 'Tạo tài khoản để chat và đặt lịch chụp.' : 'Vào tài khoản để chat và xem lịch chụp.'}
          </p>
        </div>
        <div className={`${CARD} flex w-full max-w-md flex-col gap-6 p-4 md:p-6`}>
          <nav aria-label="Đăng nhập hoặc đăng ký" className="relative rounded-full bg-sand">
            <span
              aria-hidden="true"
              className={`absolute inset-y-0 left-0 w-1/2 rounded-full border border-brand bg-paper transition-transform duration-300 ease-out motion-reduce:transition-none ${signUp ? 'translate-x-full' : ''}`}
            />
            <ul className="relative grid grid-cols-2">
              {TABS.map((t) => {
                const active = t.to === location.pathname
                return (
                  <li key={t.to}>
                    <Link
                      to={t.to}
                      replace
                      state={location.state}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-11 items-center justify-center rounded-full font-semibold ${active ? 'text-brand' : 'text-ink-soft hover:text-brand'}`}
                    >
                      {t.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
            {alert && (
              <p role="alert" className="appear rounded-2xl bg-danger-soft px-4 py-3 font-semibold text-danger">
                {alert}
              </p>
            )}
            <div>
              <Fold open={signUp}>
                <TextField
                  id="name"
                  label="Họ tên"
                  autoComplete="name"
                  value={values.name}
                  onChange={set('name')}
                  error={signUp ? errors.name : undefined}
                  className="pb-4"
                />
              </Fold>
              <TextField
                id="email"
                label="E-mail"
                type="email"
                autoComplete="username"
                value={values.email}
                onChange={set('email')}
                error={errors.email ?? taken}
              />
            </div>
            <div>
              <PasswordField
                id="password"
                label="Mật khẩu"
                autoComplete={signUp ? 'new-password' : 'current-password'}
                value={values.password}
                onChange={set('password')}
                error={errors.password}
                describedBy={signUp ? 'password-rule' : undefined}
              />
              <Fold open={signUp}>
                <p id="password-rule" className="pt-1 text-muted">
                  8–128 ký tự
                </p>
              </Fold>
            </div>
            <ActionButton type="submit" variant="primary" busy={submitting} full>
              {signUp ? (submitting ? 'Đang tạo…' : 'Tạo tài khoản') : submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </ActionButton>
          </form>
        </div>
      </div>
    </PageShell>
  )
}
