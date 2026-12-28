import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import photo from '../assets/img/hero.jpg'
import PhotoPage from '../components/PhotoPage.jsx'
import StatFilters from '../components/admin/StatFilters.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { Avatar, Chip, CARD } from '../components/ui.jsx'
import { CONVERSATION_STATUSES, STATUS_TONE, formatDateTime } from '../components/hoi-thoai/admin.jsx'

// G4: admin xem mọi hội thoại, lọc theo trạng thái (GET /api/conversations).
// Bộ lọc nằm trên URL (?trang-thai=…) nên mở thẳng / reload vẫn giữ. Tải đủ danh sách để ô lọc nào cũng có số lượng.
export default function AdminHoiThoai() {
  const [params] = useSearchParams()
  const status = params.get('trang-thai')
  const { data, error, loading, reload, refresh } = useApi('/api/conversations')
  useLive(refresh) // tin mới của khách tự lên đầu danh sách, số đếm đổi theo
  const shown = data?.conversations.filter((c) => !status || c.status === status)

  return (
    <PhotoPage
      title="Hội thoại với khách"
      eyebrow="Quản lý studio"
      photo={photo}
      banner={
        <StatFilters
          base="/admin/hoi-thoai"
          statuses={CONVERSATION_STATUSES}
          items={error ? null : data?.conversations}
          current={status}
        />
      }
    >
      {loading ? (
        <LoadingState shape="people" label="Đang tải hội thoại…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <EmptyState>
          {status ? `Không có hội thoại nào ở trạng thái "${status}".` : 'Chưa có hội thoại nào.'}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {shown.map((c) => (
            <li key={c.id}>
              <Link
                to={`/admin/hoi-thoai/${encodeURIComponent(c.id)}`}
                className={`${CARD} press flex h-full flex-col gap-3 border-l-4 p-4 hover:bg-sand-soft md:p-6 ${c.unread > 0 ? 'border-brand' : 'border-line'}`}
              >
                <span className="flex items-center gap-3">
                  <Avatar size="lg" tone={c.unread > 0 ? 'ink' : 'sand'}>
                    {c.customer.name.charAt(0)}
                  </Avatar>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-serif text-xl break-words">{c.customer.name}</span>
                    <span className="text-sm text-muted">{formatDateTime(c.updatedAt)}</span>
                  </span>
                </span>
                <span className="max-w-full self-start rounded-2xl rounded-tl-sm bg-sand px-4 py-3 text-ink-soft">
                  <span className="line-clamp-2 break-words">{c.lastMessage.text}</span>
                </span>
                <span className="mt-auto flex flex-wrap items-center gap-2">
                  <Chip tone={STATUS_TONE[c.status]} dot>
                    {c.status}
                  </Chip>
                  {c.unread > 0 && <Chip tone="plain">{c.unread} tin chưa đọc</Chip>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PhotoPage>
  )
}
