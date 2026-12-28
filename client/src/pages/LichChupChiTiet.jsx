import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { ActionButton, ButtonLink, CARD } from '../components/ui.jsx'
import {
  BackLink,
  FormError,
  HeldNotice,
  PriceList,
  SlotList,
  StatusChip,
  dayText,
  formatMoney,
} from '../components/booking/shared.jsx'
import { BookingSteps } from '../components/booking/BookingSteps.jsx'
import { usePayment } from '../components/booking/usePayment.js'

/** Thẻ thanh toán: nút cọc 30% (Chờ cọc) hoặc phần còn lại (đã chọn ảnh, R6). Có nút trả tiền thì đứng đầu ở 360. */
function PaymentCard({ booking, selectedCount }) {
  const { pay, paying, error } = usePayment(booking.id)
  const waitingDeposit = booking.status === 'Chờ cọc 30%'
  const owesRest = booking.status === 'Đã đặt lịch' && booking.paidAmount < booking.price
  const canPayRest = owesRest && selectedCount > 0
  const first = waitingDeposit || canPayRest ? 'order-first md:order-none' : ''

  return (
    <section aria-labelledby="thanh-toan" className={`${CARD} ${first} flex flex-col gap-4 md:self-start p-4 md:p-6`}>
      <h2 id="thanh-toan" className="text-2xl">
        Thanh toán
      </h2>
      <PriceList booking={booking} />
      <p>
        Trạng thái thanh toán: <StatusChip>{booking.paymentStatus}</StatusChip>
      </p>
      <HeldNotice booking={booking} />
      {waitingDeposit && !booking.heldAmount && (
        <>
          <ActionButton variant="primary" full onClick={() => pay('deposit')} busy={paying}>
            {paying ? 'Đang chuyển tới trang thanh toán…' : `Thanh toán cọc 30% · ${formatMoney(booking.deposit)}`}
          </ActionButton>
          <p className="text-muted">Bạn sẽ sang trang VNPay để thanh toán. Lịch chỉ được giữ sau khi cọc thành công.</p>
        </>
      )}
      {owesRest && !canPayRest && (
        <p>Còn lại {formatMoney(booking.price - booking.paidAmount)}, trả sau khi chụp và chọn ảnh.</p>
      )}
      {canPayRest && (
        <>
          <ActionButton variant="primary" full onClick={() => pay('remaining')} busy={paying}>
            {paying
              ? 'Đang chuyển tới trang thanh toán…'
              : `Thanh toán phần còn lại · ${formatMoney(booking.price - booking.paidAmount)}`}
          </ActionButton>
          <p className="text-muted">Bạn sẽ sang trang VNPay để thanh toán. Trả đủ thì nhận được file ảnh.</p>
        </>
      )}
      {booking.status === 'Đã hủy' && <p>Booking đã hủy: {booking.cancelReason}</p>}
      <FormError>{error}</FormError>
    </section>
  )
}

// G7: chi tiết một booking của khách (GET /api/bookings/:id), bắt đầu thanh toán cọc 30%.
export default function LichChupChiTiet() {
  const { id } = useParams()
  const { data, error, loading, reload } = useApi(`/api/bookings/${encodeURIComponent(id)}`)
  const b = data?.booking
  const cancelled = b?.status === 'Đã hủy'
  const gallery = useApi(b && !cancelled ? `/api/bookings/${encodeURIComponent(id)}/gallery` : null)
  const g = gallery.data?.gallery

  return (
    <SimplePage title={`Booking ${id}`}>
      <BackLink to="/lich-chup">Lịch chụp của tôi</BackLink>
      {loading ? (
        <LoadingState shape="booking" label="Đang tải booking…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          {cancelled ? null : gallery.error ? (
            <ErrorState error={gallery.error} onRetry={gallery.reload} />
          ) : g ? (
            <BookingSteps booking={b} gallery={g} />
          ) : (
            <LoadingState shape="card" label="Đang tải tiến trình…" />
          )}
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <div className="flex flex-col gap-6 xl:col-span-2">
              <p className="flex flex-wrap items-center gap-2">
                <StatusChip>{b.status}</StatusChip>
                {b.status === 'Chờ cọc 30%' && (
                  <span>{b.heldAmount ? 'Chờ studio đổi giờ.' : 'Đã thống nhất lịch, chờ cọc 30% để giữ lịch.'}</span>
                )}
              </p>
              <section aria-labelledby="ngay-chup" className="flex flex-col gap-3">
                <h2 id="ngay-chup" className="text-2xl">
                  Ngày chụp: {dayText(b.date)}
                </h2>
                <SlotList booking={b} />
              </section>
              <section aria-labelledby="goi" className="flex flex-col gap-3">
                <h2 id="goi" className="text-2xl">
                  Gói chụp
                </h2>
                <dl className="grid gap-x-4 gap-y-2 md:grid-cols-2">
                  <dt className="text-muted">Gói</dt>
                  <dd className="break-words">
                    {b.package.name} ({b.package.durationMinutes / 60} giờ, {b.package.editedPhotos} ảnh chỉnh)
                  </dd>
                  <dt className="text-muted">Loại buổi chụp</dt>
                  <dd className="break-words">
                    {b.shootType}
                    {b.quantity > 1 ? ` · ${b.quantity} người` : ''}
                  </dd>
                  <dt className="text-muted">Dịch vụ thêm</dt>
                  <dd>{b.extras.length ? b.extras.map((x) => x.name).join(', ') : 'Không có'}</dd>
                </dl>
              </section>
              {(b.status === 'Đã đặt lịch' || b.status === 'Hoàn thành') && (
                <section aria-labelledby="anh" className="flex flex-col gap-3">
                  <h2 id="anh" className="text-2xl">
                    Ảnh
                  </h2>
                  <p>
                    {g?.photos.length
                      ? `Có ${g.photos.length} ảnh preview, bạn đã chọn ${g.selectedCount}/${g.maxSelect}.`
                      : 'Sau buổi chụp, studio tải ảnh preview để bạn chọn ảnh muốn chỉnh.'}
                  </p>
                  <ButtonLink
                    to={`/lich-chup/${encodeURIComponent(b.id)}/anh`}
                    variant="outline"
                    className="self-start"
                  >
                    Chọn ảnh và nhận file
                  </ButtonLink>
                </section>
              )}
            </div>
            <PaymentCard booking={b} selectedCount={g?.selectedCount ?? 0} />
          </div>
        </>
      )}
    </SimplePage>
  )
}
