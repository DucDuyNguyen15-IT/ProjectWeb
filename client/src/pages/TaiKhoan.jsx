import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { ButtonLink, CARD } from '../components/ui.jsx'
import { nextStep } from '../components/booking/steps.js'
import { StatusChip, dayText } from '../components/booking/shared.jsx'
import { formatDateTime } from '../components/hoi-thoai/admin.jsx'

const CHANNEL = { email: 'e-mail', account: 'trong tài khoản' }
const QUIET = 'inline-flex min-h-11 items-center text-brand underline underline-offset-4'

/** Việc tiếp theo của từng booking chưa xong (GET /api/bookings). */
function NextSteps() {
  const { data, error, loading, reload } = useApi('/api/bookings')
  const todo = data?.bookings.map((b) => ({ b, next: nextStep(b) })).filter((x) => x.next) ?? []
  return (
    <section aria-labelledby="viec-tiep" className="flex flex-col gap-4">
      <h2 id="viec-tiep" className="text-2xl">
        Việc cần làm tiếp
      </h2>
      {loading ? (
        <LoadingState label="Đang tải lịch chụp…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : todo.length === 0 ? (
        <EmptyState>Bạn chưa có việc nào cần làm. Chat với studio để đặt buổi chụp mới.</EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {todo.map(({ b, next }) => (
            <li key={b.id} className={`${CARD} flex flex-col gap-3 p-4 md:p-6`}>
              <div className="flex flex-col gap-1">
                <h3 className="break-words text-xl">{b.shootType}</h3>
                <p className="text-muted">
                  {b.id} · <span className="whitespace-nowrap">{dayText(b.date)}</span>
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
    <section aria-labelledby="nhac-lich" className="flex flex-col gap-4">
      <h2 id="nhac-lich" className="text-2xl">
        Nhắc lịch
      </h2>
      {loading ? (
        <LoadingState label="Đang tải nhắc lịch…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.reminders.length === 0 ? (
        <EmptyState>Chưa có nhắc lịch. Nhắc lịch xuất hiện sau khi bạn cọc 30%.</EmptyState>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {data.reminders.map((r) => (
            <li key={r.id} className={`${CARD} flex flex-col gap-2 p-4 md:p-6`}>
              <p className="flex flex-wrap gap-x-2 font-semibold">
                <span>{r.milestone.label} ·</span>
                <span className="whitespace-nowrap">
                  {r.milestone.start} {dayText(r.milestone.date)}
                </span>
              </p>
              <p>{r.text}</p>
              <p className="text-muted">
                Gửi lúc <span className="whitespace-nowrap">{formatDateTime(r.sendAt)}</span> qua{' '}
                {r.channels.map((c) => CHANNEL[c] ?? c).join(' và ')}.
              </p>
              <p className="flex items-center gap-2 text-muted">
                E-mail: <StatusChip>{r.emailStatus}</StatusChip>
              </p>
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
    <SimplePage title="Tài khoản của tôi">
      <p className="text-lg">Chào {user.name}</p>
      <NextSteps />
      <ul className="flex flex-wrap gap-x-6">
        <li>
          <Link to="/lich-chup" className={QUIET}>
            Lịch chụp của tôi
          </Link>
        </li>
        <li>
          <Link to="/tu-van" className={QUIET}>
            Chat với studio
          </Link>
        </li>
        <li>
          <Link to="/" className={QUIET}>
            Xem gói chụp
          </Link>
        </li>
      </ul>
      <Reminders />
    </SimplePage>
  )
}
