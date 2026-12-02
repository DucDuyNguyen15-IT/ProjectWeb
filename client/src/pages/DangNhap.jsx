import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { SimplePage } from '../components/layout.jsx'
import { TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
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

// Tài khoản demo cho người chấm (FRONTEND.md mục 3), chỉ là chữ, không có nút điền sẵn.
const DEMO_ACCOUNTS = [
  ['Khách hàng (Linh)', 'linh@gradstudio.test', 'linh-demo'],
  ['Quản lý studio (Thảo)', 'thao@gradstudio.test', 'thao-demo'],
  ['Nhân viên makeup (Mai)', 'mai@gradstudio.test', 'mai-demo'],
  ['Nhân viên chụp (Tuấn)', 'tuan@gradstudio.test', 'tuan-demo'],
  ['Superadmin', 'superadmin@gradstudio.test', 'superadmin-demo'],
]

export default function DangNhap() {
  const { user, login } = useAuth()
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
    <SimplePage title="Đăng nhập">
      <div className={`${CARD} w-full max-w-md p-6`}>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {formError && <p role="alert" className="font-semibold text-danger">{formError}</p>}
          <TextField
            id="email"
            label="E-mail"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          <TextField
            id="password"
            label="Mật khẩu"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <ActionButton type="submit" variant="primary" disabled={submitting} full>
            {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </ActionButton>
        </form>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-serif text-2xl">Tài khoản demo</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4">Vai trò</th>
                <th scope="col" className="py-2 pr-4">E-mail</th>
                <th scope="col" className="py-2">Mật khẩu</th>
              </tr>
            </thead>
            <tbody>
              {DEMO_ACCOUNTS.map(([role, mail, pass]) => (
                <tr key={mail} className="border-b border-line">
                  <td className="py-2 pr-4">{role}</td>
                  <td className="py-2 pr-4">{mail}</td>
                  <td className="py-2">{pass}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </SimplePage>
  )
}
