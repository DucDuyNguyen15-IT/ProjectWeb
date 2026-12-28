import { useRef, useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'
import { FieldError } from '../Field.jsx'
import { ActionButton, TEXTAREA } from '../ui.jsx'
import { useFormErrors } from '../useFormErrors.js'

// 03-conversations.md: text 1–1000 ký tự sau khi bỏ khoảng trắng hai đầu.
function validate({ text }) {
  const t = text.trim()
  if (!t) return { text: 'Nhập nội dung tin nhắn.' }
  if (t.length > 1000) return { text: 'Tin nhắn tối đa 1000 ký tự.' }
  return {}
}

/** Gửi tin nhắn chữ, dùng cho cả khách và quản lý: POST /api/conversations/:id/messages → onSent(message). */
export function MessageForm({ conversationId, label, onSent }) {
  const request = useRequest()
  const [text, setText] = useState('')
  const box = useRef(null)
  const { errors, formError, submitting, submit } = useFormErrors({ text }, validate)

  async function onSubmit(e) {
    e.preventDefault()
    if (submitting) return
    const ok = await submit(async () => {
      const data = await request(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { text: text.trim() },
      })
      onSent(data.message)
    })
    if (!ok) return
    // Chữ gõ thêm trong lúc đang gửi thì giữ lại.
    setText((now) => (now === text ? '' : now))
    box.current.focus()
  }

  // Bàn phím thật: Enter gửi, Shift+Enter xuống dòng. Điện thoại: Enter xuống dòng, gửi bằng nút.
  // isComposing: Enter đang chốt chữ của bộ gõ tiếng Việt, không phải gửi.
  function onKeyDown(e) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    if (window.matchMedia('(pointer: coarse)').matches) return
    e.preventDefault()
    e.currentTarget.form.requestSubmit()
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2 border-t border-line pt-4">
      {formError && (
        <p role="alert" className="font-semibold text-danger">
          {formError}
        </p>
      )}
      <label htmlFor="text" className="font-semibold">
        {label}
      </label>
      <div className="flex items-end gap-2 md:gap-3">
        <textarea
          ref={box}
          id="text"
          name="text"
          rows={2}
          className={`${TEXTAREA} min-w-0 flex-1 resize-none`}
          aria-describedby={errors.text ? 'text-error' : undefined}
          aria-invalid={errors.text ? true : undefined}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <ActionButton type="submit" busy={submitting}>
          Gửi
        </ActionButton>
      </div>
      <FieldError id="text" error={errors.text} />
    </form>
  )
}
