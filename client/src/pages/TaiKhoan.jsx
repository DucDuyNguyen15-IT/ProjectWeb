import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../api/useApi.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { ButtonLink, CARD } from '../components/ui.jsx'
import { StatusChip, dayText } from '../components/booking/shared.jsx'
import { formatDateTime } from '../components/hoi-thoai/admin.jsx'

const CHANNEL = { email: 'E-mail', account: 'Trong tài khoản' }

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
            Xem gói chụp và chat với studio
          </ButtonLink>
        </li>
        <li>
          <ButtonLink to="/lich-chup" variant="outline">
            Lịch chụp của tôi
          </ButtonLink>
        </li>
      </ul>
      <Reminders />
    </SimplePage>
  )
}
