import { useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'
import { FieldError } from '../Field.jsx'
import { ActionButton } from '../ui.jsx'
import { useFormErrors } from '../useFormErrors.js'

// 03-conversations.md: text 1–1000 ký tự sau khi bỏ khoảng trắng hai đầu.
function validate({ text }) {
  const t = text.trim()
  if (!t) return { text: 'Nhập nội dung tin nhắn.' }
  if (t.length > 1000) return { text: 'Tin nhắn tối đa 1000 ký tự.' }
  return {}
}

/** Gửi tin nhắn chữ, dùng cho cả khách và admin: POST /api/conversations/:id/messages → onSent(message). */
export function MessageForm({ conversationId, label, onSent }) {
  const request = useRequest()
  const [text, setText] = useState('')
  const { errors, formError, submitting, submit } = useFormErrors({ text }, validate)

  async function onSubmit(e) {
    e.preventDefault()
    const ok = await submit(async () => {
      const data = await request(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: 'POST',
        body: { text: text.trim() },
      })
      onSent(data.message)
    })
    if (ok) setText('')
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3 border-t border-line pt-4">
      {formError && (
        <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 font-semibold text-danger">
          {formError}
        </p>
      )}
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="text" className="font-semibold">
          {label}
        </label>
        {/* Thanh soạn tin bo tròn liền một khối với nút Gửi. */}
        <div
          className={`flex items-center gap-2 rounded-full border bg-sand-soft p-1 pl-4 focus-within:border-brand focus-within:bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${
            errors.text ? 'border-2 border-danger' : 'border-line-strong'
          }`}
        >
          <input
            id="text"
            name="text"
            type="text"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-ink focus:outline-none"
            aria-describedby={errors.text ? 'text-error' : undefined}
            aria-invalid={errors.text ? true : undefined}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <ActionButton type="submit" variant="primary" busy={submitting} className="flex-none">
            {submitting ? 'Đang gửi…' : 'Gửi'}
          </ActionButton>
        </div>
        <FieldError id="text" error={errors.text} />
      </div>
    </form>
  )
}
