import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import photo from '../assets/img/ky-yeu.jpg'
import PhotoPage from '../components/PhotoPage.jsx'
import StatFilters from '../components/admin/StatFilters.jsx'
import { DateTile, PaidBar, waitingFor } from '../components/admin/BookingBits.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { ArrowRight } from '../components/Icons.jsx'
import { CARD, Chip } from '../components/ui.jsx'
import { PACKAGE_PHOTOS } from '../components/packagePhotos.js'
import { BOOKING_STATUSES, StatusChip, formatMoney } from '../components/booking/shared.jsx'

function BookingCard({ booking: b }) {
  return (
    <Link
      to={`/admin/booking/${encodeURIComponent(b.id)}`}
      className={`${CARD} press flex flex-col overflow-hidden hover:bg-sand-soft md:flex-row`}
    >
      {PACKAGE_PHOTOS[b.package.id] && (
        <span className="relative h-32 flex-none md:h-auto md:w-48">
          <img
            src={PACKAGE_PHOTOS[b.package.id]}
            alt=""
            width="1200"
            height="800"
            className="absolute inset-0 size-full object-cover"
          />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-4 p-4 md:p-6 xl:flex-row xl:items-center xl:gap-8">
        <span className="flex min-w-0 flex-1 gap-4">
          <DateTile date={b.date} />
          <span className="flex min-w-0 flex-col gap-2">
            <span className="flex flex-wrap items-center gap-2">
              <strong className="whitespace-nowrap text-brand">{b.id}</strong>
              <StatusChip>{b.status}</StatusChip>
              <StatusChip>{b.paymentStatus}</StatusChip>
              {b.heldAmount > 0 && <Chip tone="danger">Đang giữ {formatMoney(b.heldAmount)}</Chip>}
            </span>
            <span className="font-serif text-xl break-words">{b.customer.name}</span>
            <span className="break-words text-muted">
              {b.package.name} ·{' '}
              <span className="whitespace-nowrap">
                {b.makeup ? b.makeup.start : b.shoot.start}–{b.shoot.end}
              </span>{' '}
              · {b.shoot.roomName}
            </span>
          </span>
        </span>
        <span className="flex flex-col gap-2 xl:w-72">
          <PaidBar booking={b} />
          <span className="flex items-center justify-between gap-3 font-semibold">
            {waitingFor(b)}
            <ArrowRight className="text-brand" />
          </span>
        </span>
      </span>
    </Link>
  )
}

// G10: admin xem mọi booking kèm trạng thái thanh toán (GET /api/bookings).
// Tải đủ danh sách một lần để ô lọc nào cũng có số lượng; lọc theo URL (?trang-thai=…) ngay trên danh sách đó.
export default function AdminBooking() {
  const [params] = useSearchParams()
  const status = params.get('trang-thai')
  const { data, error, loading, reload, refresh } = useApi('/api/bookings')
  useLive(refresh)
  const shown = data?.bookings.filter((b) => !status || b.status === status)

  return (
    <PhotoPage
      title="Booking"
      eyebrow="Quản lý studio"
      photo={photo}
      banner={
        <StatFilters
          base="/admin/booking"
          statuses={BOOKING_STATUSES}
          items={error ? null : data?.bookings}
          current={status}
        />
      }
    >
      {loading ? (
        <LoadingState shape="people" label="Đang tải booking…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <EmptyState>{status ? `Không có booking nào ở trạng thái "${status}".` : 'Chưa có booking nào.'}</EmptyState>
      ) : (
        <>
          <p className="text-muted">{shown.length} booking, ngày chụp muộn nhất trước</p>
          <ul className="flex flex-col gap-4">
            {shown.map((b) => (
              <li key={b.id}>
                <BookingCard booking={b} />
              </li>
            ))}
          </ul>
        </>
      )}
    </PhotoPage>
  )
}
