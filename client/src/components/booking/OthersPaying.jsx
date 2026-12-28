import { useEffect, useRef } from 'react'
import { ActionButton } from '../ui.jsx'

/** Hỏi lại trước khi sang VNPay khi có khách khác đang trả cọc cho cùng giờ (othersPaying, 06-payments.md).
 *  Thay chỗ nút thanh toán. warning: { goOn, stop } của usePayment. */
export function OthersPaying({ warning }) {
  const title = useRef(null)
  useEffect(() => title.current.focus(), [])
  return (
    <section aria-labelledby="khach-khac" className="flex flex-col gap-3 rounded-2xl border border-gold bg-cream p-4">
      <h3 id="khach-khac" ref={title} tabIndex={-1} className="text-lg">
        Có khách khác đang thanh toán giờ này
      </h3>
      <p>
        Ai cọc xong trước sẽ giữ được lịch. Nếu bạn trả sau, studio giữ khoản cọc và đổi cho bạn sang giờ khác, bạn
        không phải trả lần nữa.
      </p>
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        <ActionButton variant="primary" onClick={warning.goOn}>
          Vẫn thanh toán
        </ActionButton>
        <ActionButton onClick={warning.stop}>Để sau</ActionButton>
      </div>
    </section>
  )
}
