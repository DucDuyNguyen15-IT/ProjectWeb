import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { ActionButton, ButtonLink, CARD } from '../components/ui.jsx'
import { FormError, StatusChip, formatMoney } from '../components/booking/shared.jsx'
import { usePayment } from '../components/booking/usePayment.js'

/** Mở trang mà không có kết quả nào (chưa qua bước thanh toán của G7): hướng dẫn, không để trang trắng. */
function NoPayment() {
  return (
    <div className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <p>
        Không có kết quả thanh toán nào để hiện. Hãy bắt đầu thanh toán từ trang chi tiết booking trong Lịch chụp của
        tôi.
      </p>
      <ButtonLink to="/lich-chup" variant="outline" className="self-start">
        Lịch chụp của tôi
      </ButtonLink>
    </div>
  )
}

/** VNPay trả về nhưng server từ chối (400 chữ ký/số tiền sai, 404, 403, 409): hiện đúng lý do của server. */
function Refused({ error }) {
  const reasons = error.fields ? Object.values(error.fields) : []
  return (
    <section aria-labelledby="ket-qua" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="ket-qua" className="text-2xl">
        Kết quả thanh toán không được ghi nhận
      </h2>
      <p role="alert" className="font-semibold text-danger">
        {reasons.length ? reasons.join(' ') : error.message}
      </p>
      <p>Trạng thái booking không thay đổi. Mở booking trong Lịch chụp của tôi để xem và thanh toán lại.</p>
      <ButtonLink to="/lich-chup" variant="outline" className="self-start">
        Lịch chụp của tôi
      </ButtonLink>
    </section>
  )
}

function Result({ payment, booking }) {
  const { pay, paying, error } = usePayment(payment.bookingId)
  const ok = payment.status === 'Thành công'
  const held = !ok && booking.heldAmount > 0
  // Mở lại kết quả cũ: chỉ mời trả lại khi booking còn chờ đúng khoản này.
  const unpaid =
    payment.type === 'deposit'
      ? booking.status === 'Chờ cọc 30%'
      : booking.status === 'Đã đặt lịch' && booking.paymentStatus !== 'Đã thanh toán đủ'
  const bookingLink = `/lich-chup/${encodeURIComponent(payment.bookingId)}`

  if (payment.status === 'Chờ thanh toán') {
    return (
      <div className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
        <p>
          Giao dịch {payment.id} ({formatMoney(payment.amount)}) chưa có kết quả từ VNPay.
        </p>
        <ButtonLink to={bookingLink} variant="outline" className="self-start">
          Xem booking {payment.bookingId}
        </ButtonLink>
      </div>
    )
  }

  return (
    <section aria-labelledby="ket-qua" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="ket-qua" className="flex flex-wrap items-center gap-3 text-2xl">
        {ok ? 'Thanh toán thành công' : held ? 'Đã nhận tiền, chưa giữ được lịch' : 'Thanh toán chưa thành công'}{' '}
        {!held && <StatusChip>{payment.status}</StatusChip>}
      </h2>
      <p>
        Giao dịch {payment.id}: {formatMoney(payment.amount)} (
        {payment.type === 'deposit' ? 'cọc 30%' : 'phần còn lại 70%'}) cho booking {payment.bookingId}.
      </p>
      {!ok && payment.failureReason && <p className="font-semibold text-danger">{payment.failureReason}</p>}
      <p className="flex flex-wrap items-center gap-2">
        Booking {booking.id}: <StatusChip>{booking.status}</StatusChip> <StatusChip>{booking.paymentStatus}</StatusChip>
      </p>
      {ok ? (
        <p>
          {payment.type === 'deposit'
            ? 'Studio đã giữ lịch cho bạn và sẽ gửi nhắc lịch trước buổi chụp.'
            : 'Bạn đã thanh toán đủ. Bấm Nhận ảnh khi đã có link file ảnh.'}
        </p>
      ) : held ? null : booking.status === 'Chờ cọc 30%' ? (
        <p>Booking vẫn ở trạng thái Chờ cọc 30%, studio chưa giữ lịch cho bạn. Bạn có thể thanh toán lại.</p>
      ) : (
        <p>
          {unpaid ? 'Booking không thay đổi.' : 'Giao dịch này không còn hiệu lực, bạn không cần trả lại khoản này.'}
        </p>
      )}
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        {!ok && !held && unpaid && (
          <ActionButton variant="primary" onClick={() => pay(payment.type)} busy={paying}>
            {paying ? 'Đang chuyển tới trang thanh toán…' : 'Thanh toán lại'}
          </ActionButton>
        )}
        {ok && payment.type === 'remaining' && <ButtonLink to={`${bookingLink}/anh`}>Đến trang nhận ảnh</ButtonLink>}
        <ButtonLink to={bookingLink} variant={ok && payment.type === 'deposit' ? 'primary' : 'outline'}>
          Xem booking {payment.bookingId}
        </ButtonLink>
        {ok && payment.type === 'deposit' && (
          <ButtonLink to="/tai-khoan" variant="outline">
            Xem nhắc lịch
          </ButtonLink>
        )}
      </div>
      <FormError>{error}</FormError>
    </section>
  )
}

/** Gửi mọi tham số vnp_* tới POST /api/payments/vnpay-return đúng một lần cho mỗi lần thử. */
function VnpayReturn({ params }) {
  const request = useRequest()
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ attempt: -1, data: null, error: null })
  const sent = useRef(-1)

  useEffect(() => {
    // StrictMode chạy effect hai lần trên cùng một instance: ref giữ lại, nên lần thừa không gửi lặp.
    // Không abort ở cleanup: request đã tới server thì phải nhận được câu trả lời.
    if (sent.current === attempt) return
    sent.current = attempt
    request('/api/payments/vnpay-return', { method: 'POST', body: params })
      .then((data) => setState({ attempt, data, error: null }))
      .catch((error) => setState({ attempt, data: null, error }))
  }, [attempt, params, request])

  if (state.attempt !== attempt) return <LoadingState label="Đang xác nhận kết quả với VNPay…" />
  const { data, error } = state
  if (error && [400, 403, 404, 409].includes(error.status)) return <Refused error={error} />
  if (error) return <ErrorState error={error} onRetry={() => setAttempt((n) => n + 1)} />
  return <Result payment={data.payment} booking={data.booking} />
}

/** Mở lại một payment đã biết id (?paymentId=…): GET /api/payments/:id. */
function PaymentById({ paymentId }) {
  const { data, error, loading, reload } = useApi(`/api/payments/${encodeURIComponent(paymentId)}`)
  if (error?.status === 404) return <NoPayment />
  if (loading) return <LoadingState label="Đang tải kết quả thanh toán…" />
  if (error) return <ErrorState error={error} onRetry={reload} />
  return <Result payment={data.payment} booking={data.booking} />
}

// After G7/G9: VNPay trả trình duyệt về /thanh-toan/ket-qua?vnp_…, trang tĩnh chuyển sang route này
// giữ nguyên tham số (06-payments.md). Server kiểm tra chữ ký rồi mới đổi trạng thái.
export default function KetQuaThanhToan() {
  const [search] = useSearchParams()
  const [vnp] = useState(() => {
    const entries = [...search].filter(([k]) => k.startsWith('vnp_'))
    return entries.length ? Object.fromEntries(entries) : null
  })
  const paymentId = search.get('paymentId')

  return (
    <SimplePage title="Kết quả thanh toán" narrow>
      {vnp ? <VnpayReturn params={vnp} /> : paymentId ? <PaymentById paymentId={paymentId} /> : <NoPayment />}
    </SimplePage>
  )
}
