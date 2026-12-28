import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { CARD, Chip } from '../components/ui.jsx'
import { BOOKING_STATUSES, StatusChip, formatDate, formatMoney } from '../components/booking/shared.jsx'

const detailLink = (b) => `/admin/booking/${encodeURIComponent(b.id)}`
const LINK = 'inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4'
const hours = (b) => `${b.makeup ? b.makeup.start : b.shoot.start}–${b.shoot.end}`

// G10: admin xem mọi booking kèm trạng thái thanh toán (GET /api/bookings?status=…).
// Bộ lọc nằm trên URL (?trang-thai=…). 360/768: thẻ; 1280: bảng. Cả hai dùng chung dữ liệu của một request.
export default function AdminBooking() {
  const [params] = useSearchParams()
  const status = params.get('trang-thai')
  const { data, error, loading, reload } = useApi(
    status ? `/api/bookings?status=${encodeURIComponent(status)}` : '/api/bookings',
  )

  const filters = [{ label: 'Tất cả', to: '/admin/booking', active: !status }].concat(
    BOOKING_STATUSES.map((s) => ({
      label: s,
      to: `/admin/booking?trang-thai=${encodeURIComponent(s)}`,
      active: status === s,
    })),
  )

  return (
    <SimplePage title="Booking">
      <nav aria-label="Lọc theo trạng thái">
        <ul className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <li key={f.label}>
              <Link
                to={f.to}
                aria-current={f.active ? 'page' : undefined}
                className={`press inline-flex min-h-11 items-center rounded-full border px-4 ${
                  f.active ? 'border-ink bg-ink text-cream' : 'border-line-strong text-ink hover:bg-sand'
                }`}
              >
                {f.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {loading ? (
        <LoadingState shape="table" label="Đang tải booking…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.bookings.length === 0 ? (
        <EmptyState>{status ? `Không có booking nào ở trạng thái "${status}".` : 'Chưa có booking nào.'}</EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:hidden">
            {data.bookings.map((b) => (
              <li key={b.id} className={`${CARD} flex flex-col gap-2 p-4 md:p-6`}>
                <p className="flex flex-wrap items-center gap-2">
                  <strong>{b.id}</strong> <StatusChip>{b.status}</StatusChip> <StatusChip>{b.paymentStatus}</StatusChip>
                  {b.heldAmount > 0 && <Chip tone="danger">Đang giữ {formatMoney(b.heldAmount)}</Chip>}
                </p>
                <p className="break-words">{b.customer.name}</p>
                <p className="break-words text-muted">
                  {b.package.name} · {formatDate(b.date)} · <span className="whitespace-nowrap">{hours(b)}</span>
                </p>
                <Link to={detailLink(b)} className={`${LINK} self-start`}>
                  Mở {b.id}
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto xl:block">
            <table className={`${CARD} w-full text-left`}>
              <caption className="pb-2 text-left text-muted">
                {data.bookings.length} booking, ngày chụp muộn nhất trước
              </caption>
              <thead>
                <tr className="border-b border-line">
                  {['Mã', 'Khách', 'Gói', 'Ngày chụp', 'Trạng thái', 'Thanh toán', 'Hành động'].map((h) => (
                    <th key={h} scope="col" className="p-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.bookings.map((b) => (
                  <tr key={b.id} className="border-b border-line align-top">
                    <th scope="row" className="whitespace-nowrap p-4">
                      {b.id}
                    </th>
                    <td className="break-words p-4">{b.customer.name}</td>
                    <td className="break-words p-4">{b.package.name}</td>
                    <td className="whitespace-nowrap p-4">
                      {formatDate(b.date)}
                      <br />
                      {hours(b)}
                    </td>
                    <td className="whitespace-nowrap p-4">
                      <StatusChip>{b.status}</StatusChip>
                    </td>
                    <td className="whitespace-nowrap p-4">
                      <StatusChip>{b.paymentStatus}</StatusChip>
                      {b.heldAmount > 0 && <Chip tone="danger">Đang giữ {formatMoney(b.heldAmount)}</Chip>}
                    </td>
                    <td className="whitespace-nowrap p-4">
                      <Link to={detailLink(b)} className={LINK}>
                        Mở {b.id}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </SimplePage>
  )
}
