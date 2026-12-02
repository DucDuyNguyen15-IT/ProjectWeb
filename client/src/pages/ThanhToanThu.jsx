import { useState } from 'react'
import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { ActionButton, ButtonLink, CARD } from '../components/ui.jsx'
import { FormError, StatusChip, formatMoney } from '../components/booking/shared.jsx'
import { useGoTo } from '../components/booking/usePayment.js'

const TYPE = { deposit: 'Cọc 30%', remaining: 'Phần còn lại 70%' }

/** Mở trang khi chưa có giao dịch (chưa qua bước thanh toán của G7): hướng dẫn, không để trang trắng. */
export function NoPayment() {
  return (
    <div className="flex flex-col gap-4">
      <p>Không tìm thấy giao dịch này. Hãy bắt đầu thanh toán từ trang chi tiết booking trong Lịch chụp của tôi.</p>
      <ButtonLink to="/lich-chup" variant="outline" className="self-start">Lịch chụp của tôi</ButtonLink>
    </div>
  )
}

// After G7: cổng thanh toán THỬ của mock (06-payments.md). Không có tiền thật. Bấm một trong hai nút
// → POST /api/payments/:id/simulate → quay về returnUrl của payment (trang kết quả), như cổng thật.
export default function ThanhToanThu() {
  const { paymentId } = useParams()
  const request = useRequest()
  const goTo = useGoTo()
  const { data, error, loading, reload } = useApi(`/api/payments/${encodeURIComponent(paymentId)}`)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(null)

  async function simulate(result) {
    setSending(true)
    setSendError(null)
    try {
      const answer = await request(`/api/payments/${encodeURIComponent(paymentId)}/simulate`, {
        method: 'POST',
        body: { result },
      })
      goTo(answer.payment.returnUrl)
    } catch (e) {
      setSendError(e.message)
      setSending(false)
    }
  }

  const p = data?.payment
  return (
    <SimplePage title="Thanh toán thử">
      <p role="note" className="rounded-2xl bg-brand-soft p-4 font-semibold text-brand">
        Đây là cổng thanh toán thử của bản PA#3. Không có tiền thật được trừ.
      </p>
      {loading ? (
        <LoadingState label="Đang tải giao dịch…" />
      ) : error?.status === 404 ? (
        <NoPayment />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <section aria-labelledby="giao-dich" className={`${CARD} flex w-full max-w-xl flex-col gap-4 p-4 md:p-6`}>
          <h2 id="giao-dich" className="text-2xl">Giao dịch {p.id}</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <dt className="text-muted">Booking</dt>
            <dd>{p.bookingId}</dd>
            <dt className="text-muted">Loại</dt>
            <dd>{TYPE[p.type]}</dd>
            <dt className="text-muted">Số tiền</dt>
            <dd className="font-serif text-2xl text-brand">{formatMoney(p.amount)}</dd>
            <dt className="text-muted">Trạng thái</dt>
            <dd><StatusChip>{p.status}</StatusChip></dd>
          </dl>
          {p.status === 'Chờ thanh toán' ? (
            <div className="flex flex-col gap-3 md:flex-row">
              <ActionButton variant="primary" onClick={() => simulate('success')} disabled={sending}>
                {sending ? 'Đang gửi kết quả…' : 'Thanh toán thành công'}
              </ActionButton>
              <ActionButton onClick={() => simulate('failure')} disabled={sending}>Thanh toán thất bại</ActionButton>
            </div>
          ) : (
            <p>
              Giao dịch này đã có kết quả.{' '}
              <ButtonLink to={p.returnUrl.slice(2)} variant="outline">Xem kết quả</ButtonLink>
            </p>
          )}
          <FormError>{sendError}</FormError>
        </section>
      )}
    </SimplePage>
  )
}
