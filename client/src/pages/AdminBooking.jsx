import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { CARD, Chip, FilterBar } from '../components/ui.jsx'
import { BOOKING_STATUSES, DateBlock, StatusChip, formatDate, formatMoney } from '../components/booking/shared.jsx'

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
    <SimplePage title="Booking" art="camera">
      <FilterBar label="Lọc theo trạng thái" filters={filters} />

      {loading ? (
        <LoadingState label="Đang tải booking…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.bookings.length === 0 ? (
        <EmptyState art="camera">
          {status ? `Không có booking nào ở trạng thái "${status}".` : 'Chưa có booking nào.'}
        </EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:hidden">
            {data.bookings.map((b) => (
              <li key={b.id} className={`${CARD} flex flex-col gap-3 p-4 md:p-6`}>
                <div className="flex items-start gap-3">
                  <DateBlock ymd={b.date} />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="flex flex-wrap items-center gap-2">
                      <strong className="whitespace-nowrap">{b.id}</strong>
                      <StatusChip>{b.status}</StatusChip>
                      <StatusChip>{b.paymentStatus}</StatusChip>
                      {b.heldAmount > 0 && (
                        <Chip tone="danger">
                          Đang giữ <span className="whitespace-nowrap">{formatMoney(b.heldAmount)}</span>
                        </Chip>
                      )}
                    </p>
                    <p className="break-words font-semibold">{b.customer.name}</p>
                    <p className="break-words text-sm text-muted">
                      {b.package.name} · <span className="whitespace-nowrap">{formatDate(b.date)}</span> ·{' '}
                      <span className="whitespace-nowrap">{hours(b)}</span>
                    </p>
                  </div>
                </div>
                <Link to={detailLink(b)} className={`${LINK} self-start`}>
                  Mở {b.id}
                </Link>
              </li>
            ))}
          </ul>
          <div className={`${CARD} hidden overflow-x-auto xl:block`}>
            <table className="w-full text-left">
              <caption className="border-b border-line px-6 py-4 text-left text-sm text-muted">
                {data.bookings.length} booking, ngày chụp muộn nhất trước
              </caption>
              <thead className="bg-sand-soft text-sm text-muted">
                <tr className="border-b border-line">
                  {['Mã', 'Khách', 'Gói', 'Ngày chụp', 'Trạng thái', 'Thanh toán', 'Hành động'].map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className={`p-4 font-semibold whitespace-nowrap ${h === 'Hành động' ? 'text-right' : ''}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.bookings.map((b) => (
                  <tr key={b.id} className="align-middle hover:bg-sand-soft/70">
                    <th scope="row" className="whitespace-nowrap p-4 font-semibold text-ink">
                      {b.id}
                    </th>
                    <td className="break-words p-4 font-semibold text-ink">{b.customer.name}</td>
                    <td className="break-words p-4 text-ink-soft">{b.package.name}</td>
                    <td className="whitespace-nowrap p-4">
                      <span className="font-semibold text-ink">{formatDate(b.date)}</span>
                      <br />
                      <span className="text-sm text-muted">{hours(b)}</span>
                    </td>
                    <td className="whitespace-nowrap p-4">
                      <StatusChip>{b.status}</StatusChip>
                    </td>
                    <td className="whitespace-nowrap p-4">
                      <span className="flex flex-wrap items-center gap-2">
                        <StatusChip>{b.paymentStatus}</StatusChip>
                        {b.heldAmount > 0 && <Chip tone="danger">Đang giữ {formatMoney(b.heldAmount)}</Chip>}
                      </span>
                    </td>
                    <td className="whitespace-nowrap p-4 text-right">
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
