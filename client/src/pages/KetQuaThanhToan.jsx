import { useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { ActionButton, ButtonLink, CARD } from '../components/ui.jsx'
import { FormError, StatusChip, formatMoney } from '../components/booking/shared.jsx'
import { usePayment } from '../components/booking/usePayment.js'
import { NoPayment } from './ThanhToanThu.jsx'

function Result({ payment, booking }) {
  const { pay, paying, error } = usePayment(payment.bookingId)
  const ok = payment.status === 'Thành công'
  const bookingLink = `/lich-chup/${encodeURIComponent(payment.bookingId)}`

  if (payment.status === 'Chờ thanh toán') {
    return (
      <div className="flex flex-col gap-4">
        <p>Giao dịch {payment.id} chưa có kết quả.</p>
        <ButtonLink to={`/thanh-toan-thu/${encodeURIComponent(payment.id)}`} className="self-start">Tiếp tục thanh toán thử</ButtonLink>
      </div>
    )
  }

  return (
    <section aria-labelledby="ket-qua" className={`${CARD} flex w-full max-w-xl flex-col gap-4 p-4 md:p-6`}>
      <h2 id="ket-qua" className="flex flex-wrap items-center gap-3 text-2xl">
        {ok ? 'Thanh toán thành công' : 'Thanh toán chưa thành công'} <StatusChip>{payment.status}</StatusChip>
      </h2>
      <p>
        Giao dịch {payment.id}: {formatMoney(payment.amount)} cho booking {payment.bookingId}.
      </p>
      {ok ? (
        <p>
          Booking {booking.id} hiện ở trạng thái <StatusChip>{booking.status}</StatusChip>
          {payment.type === 'deposit'
            ? '. Studio đã giữ lịch cho bạn và sẽ gửi nhắc lịch trước buổi chụp.'
            : `. ${booking.paymentStatus}.`}
        </p>
      ) : (
        <p>{payment.failureReason}</p>
      )}
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        {!ok && (
          <ActionButton variant="primary" onClick={() => pay(payment.type)} disabled={paying}>
            {paying ? 'Đang chuyển tới trang thanh toán…' : 'Thanh toán lại'}
          </ActionButton>
        )}
        <ButtonLink to={bookingLink} variant={ok ? 'primary' : 'outline'}>Xem booking {payment.bookingId}</ButtonLink>
        {ok && payment.type === 'deposit' && <ButtonLink to="/tai-khoan" variant="outline">Xem nhắc lịch</ButtonLink>}
      </div>
      <FormError>{error}</FormError>
    </section>
  )
}

// After G7: trang kết quả mà cổng thanh toán trả về, ?paymentId=… (GET /api/payments/:id).
export default function KetQuaThanhToan() {
  const [params] = useSearchParams()
  const paymentId = params.get('paymentId')
  const { data, error, loading, reload } = useApi(paymentId ? `/api/payments/${encodeURIComponent(paymentId)}` : null)

  return (
    <SimplePage title="Kết quả thanh toán">
      {!paymentId || error?.status === 404 ? (
        <NoPayment />
      ) : loading ? (
        <LoadingState label="Đang tải kết quả thanh toán…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <Result payment={data.payment} booking={data.booking} />
      )}
    </SimplePage>
  )
}
