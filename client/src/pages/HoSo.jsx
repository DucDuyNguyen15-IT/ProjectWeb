import { useState } from 'react'
import { useApi } from '../api/useApi.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_LABEL } from '../auth/roles.js'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { PasswordField } from '../components/Field.jsx'
import { PhoneForm } from '../components/PhoneForm.jsx'
import { Done, FormError } from '../components/booking/shared.jsx'
import { PageShell } from '../components/layout.jsx'
import { ActionButton, CARD, CONTAINER } from '../components/ui.jsx'
import { useFormErrors } from '../components/useFormErrors.js'

// Giới hạn của POST /api/auth/password (01-auth.md).
function validate(v) {
  const errors = {}
  if (!v.currentPassword) errors.currentPassword = 'Nhập mật khẩu đang dùng.'
  if (v.password.length < 8 || v.password.length > 128) errors.password = 'Mật khẩu từ 8 đến 128 ký tự.'
  else if (v.password === v.currentPassword) errors.password = 'Mật khẩu mới phải khác mật khẩu đang dùng.'
  return errors
}
const EMPTY = { currentPassword: '', password: '' }

function PasswordForm() {
  const { changePassword } = useAuth()
  const [values, setValues] = useState(EMPTY)
  const [done, setDone] = useState(null)
  const { errors, formError, submitting, submit } = useFormErrors(values, validate)
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))

  async function onSubmit(e) {
    e.preventDefault()
    setDone(null)
    if (!(await submit(() => changePassword(values)))) return
    setValues(EMPTY)
    setDone('Đã đổi mật khẩu. Các thiết bị khác phải đăng nhập lại.')
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-4">
      <PasswordField
        id="currentPassword"
        label="Mật khẩu đang dùng"
        autoComplete="current-password"
        value={values.currentPassword}
        onChange={set('currentPassword')}
        error={errors.currentPassword}
      />
      <PasswordField
        id="password"
        label="Mật khẩu mới"
        autoComplete="new-password"
        hint="8–128 ký tự"
        value={values.password}
        onChange={set('password')}
        error={errors.password}
      />
      <FormError>{formError}</FormError>
      <ActionButton type="submit" variant="primary" busy={submitting} className="self-start">
        {submitting ? 'Đang lưu…' : 'Đổi mật khẩu'}
      </ActionButton>
      <Done>{done}</Done>
    </form>
  )
}

function Contact() {
  const { user } = useAuth()
  const { data, error, loading, reload, setData } = useApi('/api/auth/profile')
  const [done, setDone] = useState(null)
  if (loading) return <LoadingState shape="lines" label="Đang tải hồ sơ…" />
  if (error) return <ErrorState error={error} onRetry={reload} />
  const { name, email, phone } = data.profile
  return (
    <>
      <dl className="flex flex-col gap-3">
        {[
          ['Họ tên', name],
          ['E-mail', email],
          ['Vai trò', ROLE_LABEL[user.role]],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted">{k}</dt>
            <dd className="font-semibold break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {user.role === 'customer' && (
        <PhoneForm
          phone={phone}
          onSaved={(profile) => {
            setData({ profile })
            setDone(profile.phone ? `Đã lưu số ${profile.phone}.` : 'Đã xóa số điện thoại.')
          }}
        />
      )}
      <Done>{done}</Done>
    </>
  )
}

// /ho-so: thông tin liên hệ và mật khẩu, mọi vai trò. Mở từ tên người dùng trên header.
export default function HoSo() {
  return (
    <PageShell title="Hồ sơ">
      <div className={`${CONTAINER} flex flex-col gap-6 py-8 md:py-12`}>
        <h1 className="text-3xl xl:text-5xl">Hồ sơ</h1>
        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <section aria-labelledby="lien-he" className={`${CARD} flex min-w-0 flex-col gap-4 p-4 md:p-6`}>
            <h2 id="lien-he" className="text-2xl">
              Thông tin liên hệ
            </h2>
            <Contact />
          </section>
          <section aria-labelledby="mat-khau" className={`${CARD} flex min-w-0 flex-col gap-4 p-4 md:p-6`}>
            <h2 id="mat-khau" className="text-2xl">
              Đổi mật khẩu
            </h2>
            <PasswordForm />
          </section>
        </div>
      </div>
    </PageShell>
  )
}
