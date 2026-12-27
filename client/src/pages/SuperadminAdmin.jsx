import { useState } from 'react'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { PasswordField, TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
import { ActionButton, Avatar, CARD } from '../components/ui.jsx'
import { Done, FormError } from '../components/booking/shared.jsx'
import { formatDateTime } from '../components/hoi-thoai/admin.jsx'

const EMPTY = { name: '', email: '', password: '' }

// Giới hạn của POST /api/admins (10-admin.md).
function validate(v) {
  const e = {}
  const name = v.name.trim()
  const email = v.email.trim()
  if (name.length < 2 || name.length > 100) e.name = 'Tên từ 2 đến 100 ký tự.'
  if (email.length < 3 || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email))
    e.email = 'E-mail chưa đúng dạng (vd. ten@gradstudio.test).'
  if (v.password.length < 8 || v.password.length > 128) e.password = 'Mật khẩu từ 8 đến 128 ký tự.'
  return e
}

function CreateAdminForm({ onCreated }) {
  const send = useRequest()
  const [values, setValues] = useState(EMPTY)
  const { errors, formError, submitting, submit } = useFormErrors(values, validate)
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))
  // 409 e-mail trùng → hiện dưới ô E-mail (409 không có fields).
  // Sửa e-mail rồi thì câu lỗi về e-mail cũ không còn đúng nữa.
  const aboutEmail = formError?.includes('E-mail')
  const stillTaken = formError?.toLowerCase().includes(` ${values.email.trim().toLowerCase()} `)
  const emailTaken = aboutEmail && stillTaken ? formError : null

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send('/api/admins', {
        method: 'POST',
        body: { name: values.name.trim(), email: values.email.trim(), password: values.password },
      })
    })
    if (ok) onCreated(answer.admin) // màn cha đổi key → form mới, trống, chưa hiện lỗi
  }

  return (
    <form noValidate onSubmit={onSubmit} className={`${CARD} flex flex-col gap-4 p-4 md:p-6 xl:p-8`}>
      <h2 className="border-b border-line pb-3 text-2xl">Tạo tài khoản admin</h2>
      <TextField
        id="name"
        label="Họ tên"
        autoComplete="off"
        value={values.name}
        onChange={set('name')}
        error={errors.name}
      />
      <TextField
        id="email"
        label="E-mail"
        type="email"
        autoComplete="off"
        value={values.email}
        onChange={set('email')}
        error={errors.email ?? emailTaken}
      />
      <PasswordField
        id="password"
        label="Mật khẩu"
        autoComplete="new-password"
        hint="8–128 ký tự"
        value={values.password}
        onChange={set('password')}
        error={errors.password}
      />
      <FormError>{aboutEmail ? null : formError}</FormError>
      <ActionButton type="submit" variant="primary" busy={submitting} className="self-start">
        {submitting ? 'Đang tạo…' : 'Tạo tài khoản'}
      </ActionButton>
    </form>
  )
}

// G11: superadmin xem và tạo tài khoản admin (GET/POST /api/admins).
export default function SuperadminAdmin() {
  const { data, error, loading, reload, setData } = useApi('/api/admins')
  const [done, setDone] = useState(null)
  const [formKey, setFormKey] = useState(0)

  function onCreated(admin) {
    setFormKey((k) => k + 1)
    setData({ admins: data.admins.concat(admin) })
    setDone(`Đã tạo tài khoản cho ${admin.name}. Admin mới đăng nhập được ngay bằng ${admin.email}.`)
  }

  return (
    <SimplePage title="Tài khoản admin" art="cap">
      <Done>{done}</Done>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 xl:items-start">
        <section aria-labelledby="ds-admin" className={`${CARD} flex flex-col gap-4 p-4 md:p-6 xl:col-span-2 xl:p-8`}>
          <h2 id="ds-admin" className="border-b border-line pb-3 text-2xl">
            Admin hiện có
          </h2>
          {loading ? (
            <LoadingState label="Đang tải tài khoản admin…" />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : data.admins.length === 0 ? (
            <EmptyState art="cap">Chưa có tài khoản admin nào. Tạo tài khoản đầu tiên ở form bên cạnh.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {data.admins.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-4 first:pt-0 last:pb-0">
                  <Avatar>{a.name.charAt(0)}</Avatar>
                  <span className="flex min-w-0 flex-col gap-1">
                    <strong className="break-words text-ink">{a.name}</strong>
                    <span className="break-all text-muted">{a.email}</span>
                    <span className="text-sm text-muted">
                      Tạo lúc <span className="whitespace-nowrap">{formatDateTime(a.createdAt)}</span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <CreateAdminForm key={formKey} onCreated={onCreated} />
      </div>
    </SimplePage>
  )
}
