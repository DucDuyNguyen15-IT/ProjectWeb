import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { Avatar, Chip, CARD, FilterBar } from '../components/ui.jsx'
import { CONVERSATION_STATUSES, STATUS_TONE, formatDateTime } from '../components/hoi-thoai/admin.jsx'

// G4: admin xem mọi hội thoại, lọc theo trạng thái (GET /api/conversations?status=…).
// Bộ lọc nằm trên URL (?trang-thai=…) nên mở thẳng / reload vẫn giữ.
export default function AdminHoiThoai() {
  const [params] = useSearchParams()
  const status = params.get('trang-thai')
  const { data, error, loading, reload, refresh } = useApi(
    status ? `/api/conversations?status=${encodeURIComponent(status)}` : '/api/conversations',
  )

  useLive(refresh) // tin mới của khách tự lên đầu danh sách

  const filters = [{ label: 'Tất cả', to: '/admin/hoi-thoai', active: !status }].concat(
    CONVERSATION_STATUSES.map((s) => ({
      label: s,
      to: `/admin/hoi-thoai?trang-thai=${encodeURIComponent(s)}`,
      active: status === s,
    })),
  )

  return (
    <SimplePage title="Hội thoại với khách" art="bouquet">
      <FilterBar label="Lọc theo trạng thái" filters={filters} />

      {loading ? (
        <LoadingState label="Đang tải hội thoại…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.conversations.length === 0 ? (
        <EmptyState art="bouquet">
          {status ? `Không có hội thoại nào ở trạng thái "${status}".` : 'Chưa có hội thoại nào.'}
        </EmptyState>
      ) : (
        <ul className={`${CARD} divide-y divide-line overflow-hidden`}>
          {data.conversations.map((c) => (
            <li key={c.id}>
              <Link
                to={`/admin/hoi-thoai/${encodeURIComponent(c.id)}`}
                className={`flex min-h-11 flex-col gap-3 p-4 hover:bg-sand-soft md:px-6 xl:flex-row xl:items-center xl:gap-4 ${
                  c.unread > 0 ? 'bg-sand-soft/60' : ''
                }`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar>{c.customer.name.charAt(0)}</Avatar>
                  <span className="flex min-w-0 flex-col gap-1">
                    <strong className="break-words text-ink">{c.customer.name}</strong>
                    <span className="break-words text-muted">{c.lastMessage.text}</span>
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2 xl:flex-none xl:justify-end">
                  <Chip tone={STATUS_TONE[c.status]} dot>
                    {c.status}
                  </Chip>
                  {c.unread > 0 && <Chip tone="plain">{c.unread} tin chưa đọc</Chip>}
                  <span className="whitespace-nowrap text-sm text-muted">{formatDateTime(c.updatedAt)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SimplePage>
  )
}
