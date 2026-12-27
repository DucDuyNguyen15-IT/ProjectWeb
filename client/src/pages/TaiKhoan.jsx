import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { ButtonLink, CARD } from '../components/ui.jsx'
import { ArrowRight } from '../components/Icons.jsx'
import { nextStep } from '../components/booking/steps.js'
import { StatusChip, dayText } from '../components/booking/shared.jsx'
import { formatDateTime } from '../components/hoi-thoai/admin.jsx'

const CHANNEL = { email: 'e-mail', account: 'trong tài khoản' }
const QUIET = [
  CARD,
  'press flex min-h-11 items-center justify-between gap-2 px-4 py-3 font-semibold text-brand hover:border-brand',
].join(' ')

/** Việc tiếp theo của từng booking chưa xong (GET /api/bookings). */
function NextSteps() {
  const { data, error, loading, reload } = useApi('/api/bookings')
  const todo = data?.bookings.map((b) => ({ b, next: nextStep(b) })).filter((x) => x.next) ?? []
  return (
    <section aria-labelledby="viec-tiep" className={`${CARD} flex flex-col gap-6 p-4 md:p-6 xl:p-8`}>
      <h2 id="viec-tiep" className="border-b border-line pb-4 text-2xl">
        Việc cần làm tiếp
      </h2>
      {loading ? (
        <LoadingState label="Đang tải lịch chụp…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : todo.length === 0 ? (
        <EmptyState art="bouquet">Bạn chưa có việc nào cần làm. Chat với studio để đặt buổi chụp mới.</EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {todo.map(({ b, next }) => (
            <li
              key={b.id}
              className={`flex flex-col gap-3 rounded-2xl border bg-sand-soft p-4 md:p-6 ${
                next.waiting ? 'border-line' : 'border-brand/40'
              }`}
            >
              <div className="flex flex-col gap-1">
                <h3 className="break-words text-xl">{b.shootType}</h3>
                <p className="text-sm text-muted">
                  <span className="whitespace-nowrap">{b.id}</span> ·{' '}
                  <span className="whitespace-nowrap">{dayText(b.date)}</span>
                </p>
              </div>
              <p>{next.text}</p>
              <ButtonLink to={next.to} variant={next.waiting ? 'outline' : 'primary'} className="mt-auto self-start">
                <span>
                  {next.label}
                  <span className="sr-only"> {b.id}</span>
                </span>
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** G7: nhắc lịch của khách (GET /api/reminders), tạo khi cọc 30% thành công. */
function Reminders() {
  const { data, error, loading, reload } = useApi('/api/reminders')
  return (
    <section aria-labelledby="nhac-lich" className={`${CARD} flex flex-col gap-6 p-4 md:p-6 xl:p-8`}>
      <h2 id="nhac-lich" className="border-b border-line pb-4 text-2xl">
        Nhắc lịch
      </h2>
      {loading ? (
        <LoadingState label="Đang tải nhắc lịch…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.reminders.length === 0 ? (
        <EmptyState>Chưa có nhắc lịch. Nhắc lịch xuất hiện sau khi bạn cọc 30%.</EmptyState>
      ) : (
        <ul className="flex flex-col">
          {data.reminders.map((r) => (
            <li key={r.id} className="group flex gap-4">
              {/* Chấm vàng và đường nối dọc tạo dòng thời gian; mục cuối ẩn đường nối. */}
              <span aria-hidden="true" className="flex flex-col items-center pt-4">
                <span className="size-3 flex-none rounded-full bg-gold" />
                <span className="mt-2 w-px flex-1 bg-line group-last:hidden" />
              </span>
              <div className="mb-4 flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border border-line bg-sand-soft p-4 group-last:mb-0">
                <p className="flex flex-wrap gap-x-2 font-semibold">
                  <span>{r.milestone.label} ·</span>
                  <span className="whitespace-nowrap text-brand">
                    {r.milestone.start} {dayText(r.milestone.date)}
                  </span>
                </p>
                <p>{r.text}</p>
                <p className="text-sm text-muted">
                  Gửi lúc <span className="whitespace-nowrap">{formatDateTime(r.sendAt)}</span> qua{' '}
                  {r.channels.map((c) => CHANNEL[c] ?? c).join(' và ')}.
                </p>
                <p className="flex items-center gap-2 text-sm text-muted">
                  E-mail: <StatusChip>{r.emailStatus}</StatusChip>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// /tai-khoan: trang chủ của khách.
export default function TaiKhoan() {
  const { user } = useAuth()
  return (
    <SimplePage title="Tài khoản của tôi" intro={`Chào ${user.name}`} art="girl">
      <NextSteps />
      <ul className="grid gap-3 md:grid-cols-3">
        <li>
          <Link to="/lich-chup" className={QUIET}>
            <span>Lịch chụp của tôi</span>
            <ArrowRight />
          </Link>
        </li>
        <li>
          <Link to="/tu-van" className={QUIET}>
            <span>Chat với studio</span>
            <ArrowRight />
          </Link>
        </li>
        <li>
          <Link to="/" className={QUIET}>
            <span>Xem gói chụp</span>
            <ArrowRight />
          </Link>
        </li>
      </ul>
      <Reminders />
    </SimplePage>
  )
}
