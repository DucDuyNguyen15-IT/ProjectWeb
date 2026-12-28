import { useState } from 'react'

// Lỗi form viết tay (CLAUDE.md: không thư viện form).
// validate(values) → { field: 'thông báo' } theo giới hạn của contract; chỉ hiện sau lần gửi đầu.
// Lỗi 400 của API (ApiError.fields) hiện đúng field tới lần gửi sau; lỗi khác → formError trên form.
// Gửi bị lỗi thì focus tới ô lỗi đầu tiên của form đó; lỗi chung thì cuộn tới lời báo nếu nó đang khuất.
// Giá trị đã nhập nằm ở state của màn, hook không đụng tới nên luôn được giữ khi lỗi.
export function useFormErrors(values, validate) {
  const [tried, setTried] = useState(false)
  const [server, setServer] = useState({ fields: {}, message: null })
  const [submitting, setSubmitting] = useState(false)

  const local = validate(values)
  const errors = tried ? { ...server.fields, ...local } : {}

  // send: hàm async gọi API. Trả true khi thành công.
  async function submit(send) {
    const form = document.activeElement?.closest('form')
    const focusError = () =>
      requestAnimationFrame(() => {
        const field = form?.querySelector('[aria-invalid=true]')
        if (field) field.focus()
        else form?.querySelector('[role=alert]')?.scrollIntoView({ block: 'nearest' })
      })
    setTried(true)
    setServer({ fields: {}, message: null })
    if (Object.keys(local).length > 0) {
      focusError()
      return false
    }
    setSubmitting(true)
    try {
      await send()
      // Gửi xong thì form về trạng thái chưa gửi: màn có thể xóa trắng ô nhập mà không hiện lỗi "Nhập …".
      setTried(false)
      return true
    } catch (e) {
      const byField = e.status === 400 && e.fields
      setServer({ fields: byField ? e.fields : {}, message: byField ? null : e.message })
      focusError()
      return false
    } finally {
      setSubmitting(false)
    }
  }

  return { errors, formError: server.message, submitting, submit }
}
