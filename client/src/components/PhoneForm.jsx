import { useState } from 'react'
import { useRequest } from '../auth/AuthContext.jsx'
import { FormError } from './booking/shared.jsx'
import { TextField } from './Field.jsx'
import { ActionButton } from './ui.jsx'
import { useFormErrors } from './useFormErrors.js'

// Giới hạn của PATCH /api/auth/profile (01-auth.md). Để trống = xóa số đã lưu.
const validate = ({ phone }) =>
  phone.trim() === '' || /^(\+84|0)\d{9}$/.test(phone.replace(/[ .-]/g, ''))
    ? {}
    : { phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.' }

export function PhoneForm({ phone, onSaved }) {
  const send = useRequest()
  const [values, setValues] = useState({ phone: phone ?? '' })
  const { errors, formError, submitting, submit } = useFormErrors(values, validate)

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send('/api/auth/profile', { method: 'PATCH', body: { phone: values.phone.trim() || null } })
    })
    if (ok) onSaved(answer.profile)
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-4">
      <TextField
        id="phone"
        label="Số điện thoại"
        type="tel"
        autoComplete="tel"
        hint="Studio gọi số này khi cần trong ngày chụp."
        value={values.phone}
        onChange={(e) => setValues({ phone: e.target.value })}
        error={errors.phone}
      />
      <FormError>{formError}</FormError>
      <ActionButton type="submit" busy={submitting} className="self-start">
        {submitting ? 'Đang lưu…' : 'Lưu số điện thoại'}
      </ActionButton>
    </form>
  )
}
