import { Link } from 'react-router'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { ButtonLink, CARD } from '../components/ui.jsx'
import { nextStep } from '../components/booking/BookingSteps.jsx'
import { PACKAGE_PHOTOS } from '../components/packagePhotos.js'
import { StatusChip, dayText, formatMoney } from '../components/booking/shared.jsx'

// G7: khách xem các booking của mình (GET /api/bookings), mỗi thẻ dẫn sang chi tiết để thanh toán.
export default function LichChup() {
  const { data, error, loading, reload } = useApi('/api/bookings')

  return (
    <SimplePage title="Lịch chụp của tôi">
      <p>Xem lịch đã thống nhất với studio và thanh toán cọc 30% để giữ lịch.</p>
      {loading ? (
        <LoadingState label="Đang tải lịch chụp…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.bookings.length === 0 ? (
        <div className="flex flex-col items-center gap-4">
          <EmptyState>Bạn chưa có lịch chụp nào. Hỏi lịch với studio để bắt đầu.</EmptyState>
          <ButtonLink to="/tu-van" variant="outline">
            Chat với studio
          </ButtonLink>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.bookings.map((b) => (
            <li key={b.id}>
              <article className={`${CARD} flex h-full flex-col overflow-hidden`}>
                {PACKAGE_PHOTOS[b.package.id] && (
                  <img
                    src={PACKAGE_PHOTOS[b.package.id]}
                    alt=""
                    width="1200"
                    height="800"
                    className="h-48 w-full object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col gap-3 p-4 md:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusChip>{b.status}</StatusChip>
                    <span className="text-sm text-muted">{b.id}</span>
                  </div>
                  <h2 className="break-words text-xl">{b.package.name}</h2>
                  <p>
                    {dayText(b.date)} · {b.makeup ? `makeup ${b.makeup.start}, ` : ''}chụp {b.shoot.start}–{b.shoot.end}
                  </p>
                  <p className="text-muted">
                    Giá {formatMoney(b.price)} · đã trả {formatMoney(b.paidAmount)} ({b.paymentStatus.toLowerCase()})
                  </p>
                  {nextStep(b) && (
                    <p>
                      <strong>Bước tiếp theo:</strong> {nextStep(b)}
                    </p>
                  )}
                  <Link
                    to={`/lich-chup/${encodeURIComponent(b.id)}`}
                    className="mt-auto inline-flex min-h-11 items-center self-start font-semibold text-brand underline underline-offset-4"
                  >
                    Xem chi tiết {b.id}
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </SimplePage>
  )
}
