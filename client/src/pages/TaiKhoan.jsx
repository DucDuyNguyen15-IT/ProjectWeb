import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { ButtonLink, CARD } from '../components/ui.jsx'
import { nextStep } from '../components/booking/steps.js'
import { StatusChip, dayText } from '../components/booking/shared.jsx'
import { formatDateTime } from '../components/hoi-thoai/admin.jsx'

const CHANNEL = { email: 'E-mail', account: 'Trong tài khoản' }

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
        <LoadingState shape="cards2" label="Đang tải lịch chụp…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : todo.length === 0 ? (
        <EmptyState>Bạn chưa có việc nào cần làm. Chat với studio để đặt buổi chụp mới.</EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {todo.map(({ b, next }) => (
            <li key={b.id} className={`${CARD} flex flex-col gap-3 p-4 md:p-6`}>
              <p className="break-words text-muted">
                {b.id} · {b.shootType} · {dayText(b.date)}
              </p>
              <p className="font-semibold">{next.text}</p>
              <ButtonLink to={next.to} variant="outline" className="mt-auto self-start">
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
        <LoadingState shape="cards2" label="Đang tải nhắc lịch…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.reminders.length === 0 ? (
        <EmptyState>Chưa có nhắc lịch. Nhắc lịch xuất hiện sau khi bạn cọc 30%.</EmptyState>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {data.reminders.map((r) => (
            <li key={r.id} className={`${CARD} flex flex-col gap-2 p-4 md:p-6`}>
              <p className="flex flex-wrap items-center gap-2">
                <strong>
                  {r.milestone.label} · {r.milestone.start} {dayText(r.milestone.date)}
                </strong>
              </p>
              <p>{r.text}</p>
              <p className="flex flex-wrap items-center gap-2 text-muted">
                Gửi lúc {formatDateTime(r.sendAt)} · {r.channels.map((c) => CHANNEL[c] ?? c).join(' và ')} · E-mail:{' '}
                <StatusChip>{r.emailStatus}</StatusChip>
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
      <ul className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        <li>
          <ButtonLink to="/" variant="outline">
            Xem gói chụp
          </ButtonLink>
        </li>
        <li>
          <ButtonLink to="/tu-van" variant="outline">
            Chat với studio
          </ButtonLink>
        </li>
        <li>
          <ButtonLink to="/lich-chup" variant="outline">
            Lịch chụp của tôi
          </ButtonLink>
        </li>
      </ul>
      <NextSteps />
      <Reminders />
    </SimplePage>
  )
}
