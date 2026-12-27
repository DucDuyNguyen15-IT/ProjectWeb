import { Link } from 'react-router'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { ART } from '../components/art.js'
import { ButtonLink, CARD } from '../components/ui.jsx'
import { nextStep } from '../components/booking/steps.js'
import { DateBlock, PriceProgress, StatusChip, dayText, formatMoney } from '../components/booking/shared.jsx'

// G7: khách xem các booking của mình (GET /api/bookings), mỗi thẻ dẫn sang chi tiết để thanh toán.
export default function LichChup() {
  const { data, error, loading, reload } = useApi('/api/bookings')

  return (
    <SimplePage
      title="Lịch chụp của tôi"
      intro="Xem lịch đã thống nhất với studio và thanh toán cọc 30% để giữ lịch."
      art="camera"
    >
      {loading ? (
        <LoadingState label="Đang tải lịch chụp…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.bookings.length === 0 ? (
        <div className={`${CARD} flex flex-col items-center gap-4 p-6 text-center md:p-8`}>
          <img src={ART.camera} alt="" aria-hidden="true" className="empty-art" />
          <p className="max-w-md text-muted">Bạn chưa có lịch chụp nào. Hỏi lịch với studio để bắt đầu.</p>
          <ButtonLink to="/tu-van" variant="outline">
            Chat với studio
          </ButtonLink>
        </div>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {data.bookings.map((b) => {
            const next = nextStep(b)
            return (
              <li key={b.id}>
                <article className={`${CARD} press flex h-full flex-col gap-4 p-4 md:p-6`}>
                  <div className="flex items-start gap-4">
                    <DateBlock ymd={b.date} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusChip>{b.status}</StatusChip>
                        <span className="whitespace-nowrap text-sm text-muted">{b.id}</span>
                      </div>
                      <h2 className="break-words text-xl">{b.shootType}</h2>
                      <p className="break-words text-muted">{b.package.name}</p>
                    </div>
                  </div>
                  <p className="rounded-xl border border-line bg-sand-soft px-4 py-3">
                    <span className="whitespace-nowrap font-semibold">{dayText(b.date)}</span> ·{' '}
                    {b.makeup ? (
                      <>
                        makeup <span className="whitespace-nowrap">{b.makeup.start}</span>,{' '}
                      </>
                    ) : null}
                    chụp{' '}
                    <span className="whitespace-nowrap">
                      {b.shoot.start}–{b.shoot.end}
                    </span>
                  </p>
                  <div className="flex flex-col gap-2">
                    <PriceProgress paid={b.paidAmount} total={b.price} />
                    <p className="text-sm text-muted">
                      Giá <span className="whitespace-nowrap font-semibold text-ink">{formatMoney(b.price)}</span> · đã
                      trả{' '}
                      <span className="whitespace-nowrap font-semibold text-brand">{formatMoney(b.paidAmount)}</span> (
                      {b.paymentStatus.toLowerCase()})
                      {b.heldAmount > 0 && (
                        <>
                          {' '}
                          · studio đang giữ{' '}
                          <span className="whitespace-nowrap font-semibold text-danger">
                            {formatMoney(b.heldAmount)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  {next && <p className="rounded-xl bg-brand-soft px-4 py-2 font-semibold text-ink">{next.text}</p>}
                  <Link
                    to={`/lich-chup/${encodeURIComponent(b.id)}`}
                    className="mt-auto inline-flex min-h-11 items-center self-start font-semibold text-brand underline underline-offset-4"
                  >
                    Xem chi tiết {b.id}
                  </Link>
                </article>
              </li>
            )
          })}
        </ul>
      )}
    </SimplePage>
  )
}
