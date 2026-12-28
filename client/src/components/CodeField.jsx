import { useState } from 'react'
import { TextField } from './Field.jsx'

/** Dùng chung cho đăng ký và quên mật khẩu: ô nhập mã 6 số và nút gửi lại (onResend). sent: câu nói mã đã gửi đi đâu. */
export function CodeField({ sent, value, onChange, error, onResend, disabled }) {
  const [resend, setResend] = useState({ busy: false, message: null })

  async function sendAgain() {
    setResend({ busy: true, message: null })
    try {
      await onResend()
      onChange('')
      setResend({ busy: false, message: 'Đã gửi lại. Dùng mã trong thư mới nhất.' })
    } catch (e) {
      setResend({ busy: false, message: e.message })
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="break-words">{sent} Không thấy thì xem cả mục thư rác.</p>
      <TextField
        id="code"
        label="Mã xác minh"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
      />
      <div className="flex flex-wrap items-center gap-x-4">
        <button
          type="button"
          onClick={sendAgain}
          disabled={disabled || resend.busy}
          className="min-h-11 font-semibold text-brand underline underline-offset-4 disabled:text-muted"
        >
          {resend.busy ? 'Đang gửi…' : 'Gửi lại mã'}
        </button>
        <p aria-live="polite" className="text-muted">
          {resend.message}
        </p>
      </div>
    </div>
  )
}

export const codeError = (code) => (/^\d{6}$/.test(code.trim()) ? undefined : 'Nhập mã 6 số trong e-mail.')
