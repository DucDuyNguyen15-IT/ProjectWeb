import { useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'
import { TextField } from '../Field.jsx'
import { ActionButton } from '../ui.jsx'
import { useFormErrors } from '../useFormErrors.js'

// 03-conversations.md: text 1–1000 ký tự sau khi bỏ khoảng trắng hai đầu.
function validate({ text }) {
  const t = text.trim()
  if (!t) return { text: 'Nhập nội dung tin nhắn.' }
  if (t.length > 1000) return { text: 'Tin nhắn tối đa 1000 ký tự.' }
  return {}
}

/** Gửi tin nhắn chữ: POST /api/conversations/:id/messages → onSent(message). */
export function MessageForm({ conversationId, onSent }) {
  const request = useRequest()
  const [text, setText] = useState('')
  const { errors, formError, submitting, submit } = useFormErrors({ text }, validate)

  async function onSubmit(e) {
    e.preventDefault()
    const ok = await submit(async () => {
      const data = await request(`/api/conversations/${conversationId}/messages`, {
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
        <p role="alert" className="font-semibold text-danger">
          {formError}
        </p>
      )}
      <TextField
        id="text"
        label="Tin nhắn cho studio"
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={errors.text}
      />
      <ActionButton type="submit" variant="primary" disabled={submitting} className="self-start">
        {submitting ? 'Đang gửi…' : 'Gửi'}
      </ActionButton>
    </form>
  )
}
