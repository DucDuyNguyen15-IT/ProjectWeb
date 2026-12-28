import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME } from '../auth/roles.js'
import { CodeField, codeError } from '../components/CodeField.jsx'
import { PasswordField, TextField } from '../components/Field.jsx'
import { FormError } from '../components/booking/shared.jsx'
import { PageShell } from '../components/layout.jsx'
import { ActionButton, CARD } from '../components/ui.jsx'
import { useFormErrors } from '../components/useFormErrors.js'

// Giới hạn theo docs/api/01-auth.md.
const validateEmail = ({ email }) =>
  /^[^\s@]+@[^\s@]+$/.test(email.trim()) ? {} : { email: 'Nhập e-mail của tài khoản (vd. ten@gmail.com).' }
function validateReset({ code, password }) {
  const errors = {}
  if (codeError(code)) errors.code = codeError(code)
  if (password.length < 8 || password.length > 128) errors.password = 'Mật khẩu từ 8 đến 128 ký tự.'
  return errors
}

function ResetStep({ email, token, onBack }) {
  const { requestResetCode, resetPassword } = useAuth()
  const [values, setValues] = useState({ code: '', password: '' })
  const [verificationToken, setVerificationToken] = useState(token)
  const { errors, formError, submitting, submit } = useFormErrors(values, validateReset)

  function onSubmit(e) {
    e.preventDefault()
    submit(() => resetPassword({ email, verificationToken, code: values.code.trim(), password: values.password }))
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <CodeField
        sent={
          <>
            Nếu <strong>{email}</strong> có tài khoản, mã 6 số đã được gửi tới đó.
          </>
        }
        value={values.code}
        onChange={(code) => setValues((v) => ({ ...v, code }))}
        error={errors.code}
        onResend={async () => setVerificationToken(await requestResetCode(email))}
        disabled={submitting}
      />
      <PasswordField
        id="password"
        label="Mật khẩu mới"
        autoComplete="new-password"
        hint="8–128 ký tự"
        value={values.password}
        onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
        error={errors.password}
      />
      <FormError>{formError}</FormError>
      <ActionButton type="submit" variant="primary" busy={submitting} full>
        {submitting ? 'Đang lưu…' : 'Đặt mật khẩu và đăng nhập'}
      </ActionButton>
      <ActionButton onClick={onBack} disabled={submitting} full>
        Đổi e-mail
      </ActionButton>
    </form>
  )
}

function EmailStep({ values, setValues, onSent }) {
  const { requestResetCode } = useAuth()
  const { errors, formError, submitting, submit } = useFormErrors(values, validateEmail)

  function onSubmit(e) {
    e.preventDefault()
    submit(async () => {
      const token = await requestResetCode(values.email.trim())
      if (!token) throw new Error('Chưa đặt lại được mật khẩu qua e-mail. Liên hệ studio để được giúp.')
      onSent(token)
    })
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <TextField
        id="email"
        label="E-mail của tài khoản"
        type="email"
        autoComplete="username"
        placeholder="VD: ten@gmail.com"
        value={values.email}
        onChange={(e) => setValues({ email: e.target.value })}
        error={errors.email}
      />
      <FormError>{formError}</FormError>
      <ActionButton type="submit" variant="primary" busy={submitting} full>
        {submitting ? 'Đang gửi…' : 'Gửi mã'}
      </ActionButton>
    </form>
  )
}

// /quen-mat-khau: xin mã qua e-mail rồi đặt mật khẩu mới (POST /api/auth/password/code, /reset).
export default function QuenMatKhau() {
  const { user } = useAuth()
  const [values, setValues] = useState({ email: '' })
  const [token, setToken] = useState(null)
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />
  return (
    <PageShell title="Quên mật khẩu">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 md:py-16">
        <div className={`${CARD} flex w-full max-w-md flex-col gap-6 p-6 md:p-8`}>
          <h1 className="text-3xl">Quên mật khẩu</h1>
          {token ? (
            <ResetStep email={values.email.trim()} token={token} onBack={() => setToken(null)} />
          ) : (
            <EmailStep values={values} setValues={setValues} onSent={setToken} />
          )}
          <Link
            to="/dang-nhap"
            className="inline-flex min-h-11 items-center self-center font-semibold text-brand underline underline-offset-4"
          >
            Về đăng nhập
          </Link>
        </div>
      </div>
    </PageShell>
  )
}
