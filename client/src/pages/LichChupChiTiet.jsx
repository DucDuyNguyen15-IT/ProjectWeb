import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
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
import { PendingPayment } from '../components/booking/PendingPayment.jsx'

/**
 * Việc khách cần làm tiếp theo, là nút chính duy nhất của màn. Trả null khi chỉ còn chờ studio.
 * gallery = undefined: tải ảnh lỗi nên chưa biết đã chọn ảnh chưa; vẫn cho trả 70%, server kiểm tra lại (R6).
 */
function NextAction({ booking: b, gallery }) {
  const { pay, paying, error, refused, pending } = usePayment(b.id)
  const photosPage = `/lich-chup/${encodeURIComponent(b.id)}/anh`
  const owed = b.price - b.paidAmount

  // Nút trả tiền; link là việc phụ đứng cạnh (nếu có), note là điều cần biết trước khi trả.
  const payment = (type, label, note, link) => (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 md:flex-row">
        <ActionButton variant="primary" onClick={() => pay(type)} busy={paying}>
          {paying ? 'Đang chuyển tới trang thanh toán…' : label}
        </ActionButton>
        {link}
      </div>
      <p className="text-muted">{note}</p>
      <FormError>{error}</FormError>
      {refused && type === 'deposit' && (
        <ButtonLink to="/tu-van" variant="outline" className="md:self-start">
          Nhắn studio
        </ButtonLink>
      )}
    </div>
  )
  if (pending) return <PendingPayment pending={pending} />

  const photos = (label, variant = 'primary') => (
    <ButtonLink to={photosPage} variant={variant} className="md:self-start">
      {label}
    </ButtonLink>
  )

  if (b.status === 'Chờ cọc 30%') {
    if (b.heldAmount > 0) return null // đã nhận tiền, chờ studio đổi giờ (HeldNotice)
    return payment(
      'deposit',
      `Thanh toán cọc 30% · ${formatMoney(b.deposit)}`,
      'Thanh toán qua VNPay. Lịch chỉ được giữ sau khi cọc thành công.',
    )
  }
  if (b.status === 'Hoàn thành') return photos('Xem ảnh và tải file')
  if (gallery?.photos.length === 0) return null // chưa chụp, hoặc studio chưa tải ảnh lên
  if (gallery?.selectedCount === 0) return photos('Chọn ảnh')
  if (owed > 0)
    return payment(
      'remaining',
      `Thanh toán phần còn lại · ${formatMoney(owed)}`,
      gallery ? 'Thanh toán qua VNPay.' : 'Thanh toán qua VNPay, sau khi bạn đã chọn ảnh.',
      photos(gallery ? 'Đổi ảnh đã chọn' : 'Mở trang chọn ảnh', 'outline'),
    )
  return b.finalLinkReady ? photos('Nhận ảnh') : photos('Xem ảnh đã chọn', 'outline')
}

/** Giá, đã trả và còn phải trả. Nút trả tiền nằm ở NextAction. */
function PaymentCard({ booking: b, gallery }) {
  const extras = useApi(b.extras.length ? '/api/extras' : null)
  const owed = b.price - b.paidAmount
  return (
    <section aria-labelledby="thanh-toan" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="thanh-toan" className="text-2xl">
          Thanh toán
        </h2>
        <StatusChip>{b.paymentStatus}</StatusChip>
      </div>
      <PriceList booking={b} extraPrices={extras.data?.extras} />
      {b.status === 'Đã đặt lịch' && owed > 0 && (
        <p>
          Còn phải trả <strong>{formatMoney(owed)}</strong>
          {gallery?.selectedCount === 0 && ', trả sau khi chọn ảnh'}.
        </p>
      )}
    </section>
  )
}

/** Giờ, người chụp, gói và ảnh. Loại buổi chụp và ngày đã nằm ở tiêu đề trang. */
function ShootCard({ booking: b, gallery }) {
  const rows = [
    ['Giờ', <SlotList key="gio" booking={b} />],
    ['Gói', `${b.package.name} (${b.package.durationMinutes / 60} giờ, ${b.package.editedPhotos} ảnh chỉnh)`],
    ...(b.quantity > 1 ? [['Số người', b.quantity]] : []),
    ['Thêm', b.extras.length ? b.extras.map((x) => x.name).join(', ') : 'Không có dịch vụ thêm'],
  ]
  if (gallery)
    rows.push([
      'Ảnh',
      gallery.photos.length
        ? `${gallery.photos.length} ảnh preview, đã chọn ${gallery.selectedCount}/${gallery.maxSelect}`
        : 'Ảnh preview sẽ có sau buổi chụp.',
    ])
  return (
    <section aria-labelledby="buoi-chup" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="buoi-chup" className="text-2xl">
        Buổi chụp
      </h2>
      <dl className="grid grid-cols-4 gap-x-4 gap-y-3">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="col-span-3 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// G7: chi tiết một booking của khách (GET /api/bookings/:id), bắt đầu thanh toán cọc 30% và phần còn lại.
export default function LichChupChiTiet() {
  const { id } = useParams()
  const { data, error, loading, reload, refresh } = useApi(`/api/bookings/${encodeURIComponent(id)}`)
  const b = data?.booking
  const cancelled = b?.status === 'Đã hủy'
  const gallery = useApi(b && !cancelled ? `/api/bookings/${encodeURIComponent(id)}/gallery` : null)
  const g = gallery.data?.gallery
  useLive(() => {
    refresh()
    gallery.refresh()
  })

  return (
    <SimplePage title={b ? `${b.shootType}, ${dayText(b.date)}` : `Booking ${id}`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <BackLink to="/lich-chup">Lịch chụp của tôi</BackLink>
        {b && (
          <p className="flex flex-wrap items-center gap-2">
            Booking {b.id} <StatusChip>{b.status}</StatusChip>
          </p>
        )}
      </div>
      {loading ? (
        <LoadingState shape="booking" label="Đang tải booking…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          {cancelled && <p>Booking đã hủy: {b.cancelReason}</p>}
          {cancelled && b.paidAmount > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl bg-danger-soft p-4">
              <p className="font-semibold text-danger">Bạn đã trả {formatMoney(b.paidAmount)} cho booking này</p>
              <p>Tiền không tự chuyển lại. Nhắn studio để thống nhất về khoản này.</p>
              <ButtonLink to="/tu-van" variant="outline" className="md:self-start">
                Nhắn studio
              </ButtonLink>
            </div>
          )}
          <HeldNotice booking={b} />
          {cancelled ? null : gallery.error ? (
            <div className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
              <ErrorState error={gallery.error} onRetry={gallery.reload} />
              <NextAction booking={b} />
            </div>
          ) : g ? (
            <BookingSteps booking={b} gallery={g}>
              <NextAction booking={b} gallery={g} />
            </BookingSteps>
          ) : (
            <LoadingState shape="card" label="Đang tải tiến trình…" />
          )}
          <div className="grid gap-6 md:grid-cols-2">
            <ShootCard booking={b} gallery={g} />
            <PaymentCard booking={b} gallery={g} />
          </div>
        </>
      )}
    </SimplePage>
  )
}
