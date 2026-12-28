import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { PageShell } from '../components/layout.jsx'
import { CodeField, codeError } from '../components/CodeField.jsx'
import { Fold, PasswordField, TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
import { ActionButton, CARD } from '../components/ui.jsx'
import { POINTS } from '../components/dich-vu/Hero.jsx'
import { useApi } from '../api/useApi.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME } from '../auth/roles.js'

// Thẻ cao tối thiểu bằng form đăng ký (md:min-h-152) để hai bên cao như nhau.
// Hai cột trượt đổi chỗ cho nhau (từ 768px); cột nâu đi trên, che lúc form đổi nội dung.
const SLIDE = 'transition-transform duration-500 ease-in-out motion-reduce:transition-none'

function BrandPanel({ signUp }) {
  return (
    <div
      className={`relative z-10 flex flex-col justify-center gap-6 bg-ink-2 p-6 text-paper md:p-8 xl:p-12 ${SLIDE} ${signUp ? 'md:translate-x-full' : ''}`}
    >
      <p className="hidden font-serif text-4xl md:block xl:text-5xl">
        Grad<em className="text-gold-light">Studio</em>
      </p>
      <p className="font-serif text-xl md:text-2xl">
        Lưu lại ngày <em className="text-gold-light">ra trường</em> theo cách của bạn
      </p>
      <ul className="hidden flex-col gap-3 text-sand md:flex">
        {POINTS.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-gold-light" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  )
}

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

const validateCode = ({ code }) => (codeError(code) ? { code: codeError(code) } : {})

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

/** Bước hai của đăng ký: nhập mã đã gửi tới e-mail (POST /api/auth/register kèm mã). */
function CodeStep({ account, token, onBack }) {
  const { requestCode, register } = useAuth()
  const [values, setValues] = useState({ code: '' })
  const [verificationToken, setVerificationToken] = useState(token)
  const { errors, formError, submitting, submit } = useFormErrors(values, validateCode)

  function onSubmit(e) {
    e.preventDefault()
    submit(() => register({ ...account, verificationToken, code: values.code.trim() }))
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="appear rounded-2xl bg-danger-soft px-4 py-3 font-semibold text-danger">
          {formError}
        </p>
      )}
      <CodeField
        sent={
          <>
            Mã 6 số đã gửi tới <strong>{account.email}</strong>.
          </>
        }
        value={values.code}
        onChange={(code) => setValues({ code })}
        error={errors.code}
        onResend={async () => setVerificationToken(await requestCode(account.email))}
        disabled={submitting}
      />
      <ActionButton type="submit" variant="primary" busy={submitting} full>
        {submitting ? 'Đang kiểm tra…' : 'Xác minh và tạo tài khoản'}
      </ActionButton>
      <ActionButton onClick={onBack} disabled={submitting} full>
        Sửa thông tin
      </ActionButton>
    </form>
  )
}

/** /dang-nhap và /dang-ky: một thẻ hai cột. Hai route dùng chung component này nên chuyển qua lại
 *  không dựng lại form: e-mail đã gõ còn nguyên, ô Họ tên mở ra ngay trong thẻ. */
export default function DangNhap() {
  const { user, expired, login, requestCode, register } = useAuth()
  const location = useLocation()
  const signUp = location.pathname === '/dang-ky'
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))
  const [codeToken, setCodeToken] = useState(null) // có giá trị: đang ở bước nhập mã
  // Mỗi form giữ lỗi riêng: lỗi đăng nhập không hiện sang đăng ký.
  const signInForm = useFormErrors(values, validateSignIn)
  const signUpForm = useFormErrors(values, validateSignUp)
  const { errors, formError, submitting, submit } = signUp ? signUpForm : signInForm

  // Tới từ nút đặt lịch: nói rõ vì sao cần tài khoản, kèm tên gói vừa bấm (tải chưa xong hay lỗi thì nói chung).
  const from = location.state?.from
  const booking = from?.pathname === '/tu-van'
  const goi = booking && new URLSearchParams(from.search).get('goi')
  const services = useApi(goi ? '/api/services' : null)
  const wanted = services.data?.services.flatMap((s) => s.packages).find((p) => p.id === goi)

  // Đã đăng nhập (kể cả ngay sau khi gửi form xong): về trang đang mở dở, hoặc trang chủ của vai trò.
  if (user) return <Navigate to={from ? `${from.pathname}${from.search}` : ROLE_HOME[user.role]} replace />

  const email = values.email.trim()
  // 409 e-mail trùng → hiện dưới ô E-mail; sửa e-mail rồi thì câu lỗi về e-mail cũ không còn đúng nữa.
  const aboutEmail = signUp && formError?.startsWith('E-mail ')
  const taken = aboutEmail && formError.includes(` ${email.toLowerCase()} `) ? `${formError} Hãy đăng nhập.` : null
  const alert = aboutEmail
    ? null
    : (formError ??
      (expired && !signUp ? 'Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Vui lòng đăng nhập lại.' : null))

  function onSubmit(e) {
    e.preventDefault()
    submit(() => (signUp ? startSignUp() : login(email, values.password)))
  }

  const account = { name: values.name.trim(), email, password: values.password }
  // Server không yêu cầu mã (verificationToken null) thì tạo tài khoản luôn.
  async function startSignUp() {
    const verificationToken = await requestCode(email)
    if (verificationToken) setCodeToken(verificationToken)
    else await register(account)
  }
  const enteringCode = signUp && codeToken

  const title = enteringCode ? 'Xác minh e-mail' : signUp ? 'Đăng ký' : 'Đăng nhập'
  return (
    <PageShell title={title}>
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 md:px-8 md:py-16">
        <div className={`${CARD} grid w-full max-w-md overflow-hidden md:min-h-152 md:max-w-5xl md:grid-cols-2`}>
          <BrandPanel signUp={signUp} />
          <div
            className={`flex min-w-0 flex-col justify-center gap-6 p-6 md:p-8 xl:p-12 ${SLIDE} ${signUp ? 'md:-translate-x-full' : ''}`}
          >
            <h1 className="text-3xl">{title}</h1>
            {booking && !enteringCode && !expired && (
              <p className="break-words">
                {signUp ? 'Tạo tài khoản' : 'Đăng nhập'} để đặt {wanted ? <strong>{wanted.name}</strong> : 'lịch chụp'}{' '}
                và nhắn với studio.
              </p>
            )}
            {enteringCode ? (
              <CodeStep account={account} token={codeToken} onBack={() => setCodeToken(null)} />
            ) : (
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
                      placeholder="VD: Nguyễn Văn An"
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
                    placeholder="VD: ten@gmail.com"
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
                    placeholder={signUp ? 'Đặt mật khẩu của bạn' : 'Nhập mật khẩu của bạn'}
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
                  <Fold open={!signUp}>
                    <Link
                      to="/quen-mat-khau"
                      className="inline-flex min-h-11 items-center text-brand underline underline-offset-4"
                    >
                      Quên mật khẩu?
                    </Link>
                  </Fold>
                </div>
                <ActionButton type="submit" variant="primary" busy={submitting} full>
                  {signUp ? (submitting ? 'Đang gửi…' : 'Tạo tài khoản') : submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
                </ActionButton>
              </form>
            )}
            <p className="flex flex-wrap items-center justify-center gap-x-2">
              {signUp ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}
              <Link
                to={signUp ? '/dang-nhap' : '/dang-ky'}
                replace
                state={location.state}
                className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4"
              >
                {signUp ? 'Đăng nhập' : 'Đăng ký'}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
