import { useEffect, useRef } from 'react'
import { ActionButton } from '../ui.jsx'

/**
 * Booking đang có một giao dịch chưa xong (usePayment.pending). Đã thử trên VNPay sandbox: mở lại thì trang đang trả
 * ở tab kia ngừng nhận tiền, và nếu đã nhập thẻ thì VNPay không cho mở lại nữa. Nên để khách tự chọn.
 */
export function PendingPayment({ pending }) {
  const title = useRef(null)
  useEffect(() => title.current?.focus(), [])
  return (
    <section
      aria-labelledby="dang-tra"
      className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-cream p-4"
    >
      <h3 id="dang-tra" ref={title} tabIndex={-1} className="text-lg">
        Bạn đang có một giao dịch chưa xong
      </h3>
      <p>Trang VNPay còn mở ở tab khác thì hãy trả tiếp ở đó. Mở lại ở đây sẽ làm trang kia ngừng hoạt động.</p>
      <p>
        Nếu bạn đã nhập thẻ rồi rời đi, VNPay không cho mở lại. Bạn thanh toán lại được từ{' '}
        <strong>{pending.until}</strong>.
      </p>
      <div className="flex flex-col gap-3 md:flex-row">
        <ActionButton variant="primary" onClick={pending.reopen}>
          Mở lại trang VNPay
        </ActionButton>
        <ActionButton variant="outline" onClick={pending.later}>
          Để sau
        </ActionButton>
      </div>
    </section>
  )
}
