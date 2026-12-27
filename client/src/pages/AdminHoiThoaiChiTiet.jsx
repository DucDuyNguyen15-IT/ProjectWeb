import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import { PageBand, PageShell } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { Avatar, Chip, CARD, CONTAINER } from '../components/ui.jsx'
import { BackLink } from '../components/booking/shared.jsx'
import { STATUS_TONE, formatDateTime, slotText } from '../components/hoi-thoai/admin.jsx'
import { MessageForm } from '../components/tu-van/MessageForm.jsx'
import { LiveStatus } from '../components/tu-van/LiveStatus.jsx'
import { withMessage } from '../components/tu-van/format.js'
import ProposalForm from '../components/hoi-thoai/ProposalForm.jsx'
import CreateBookingForm from '../components/hoi-thoai/CreateBookingForm.jsx'

/** Tin nhắn trong chat; tin request / proposal có thêm thẻ chi tiết. */
function Message({ m, proposals }) {
  const studio = m.sender.role === 'admin'
  const proposal = m.proposalId && proposals.find((p) => p.id === m.proposalId)
  const isProposal = m.type === 'proposal'
  const bubbleClass = isProposal
    ? 'rounded-2xl border-2 border-brand/40 bg-paper px-4 py-3 text-ink-soft shadow-card'
    : studio
      ? 'rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-paper shadow-card'
      : 'rounded-2xl rounded-bl-sm border border-line bg-paper px-4 py-3 text-ink-soft shadow-card'
  return (
    <li className={`appear flex flex-col gap-1 ${studio ? 'items-end' : 'items-start'}`}>
      <div className={`flex max-w-full flex-col gap-2 md:max-w-4/5 ${bubbleClass}`}>
        {m.type === 'request' && <strong className={studio ? 'text-gold-light' : 'text-ink'}>Yêu cầu đặt lịch</strong>}
        {m.type === 'proposal' && <strong className="font-serif text-lg text-ink">Đề xuất lịch</strong>}
        <p className="break-words">{m.text}</p>
        {m.requestDetails?.note && <p className="break-words">Ghi chú của khách: {m.requestDetails.note}</p>}
        {proposal && (
          <p className="flex flex-wrap items-center gap-2">
            <Chip tone={STATUS_TONE[proposal.status]} dot>
              {proposal.status}
            </Chip>
          </p>
        )}
      </div>
      <p className="px-1 text-sm text-muted">
        {m.sender.name} · <span className="whitespace-nowrap">{formatDateTime(m.sentAt)}</span>
      </p>
    </li>
  )
}

// G4 (trả lời), G5 (kiểm tra trùng + đề xuất), G6 (tạo booking khi khách đã đồng ý).
export default function AdminHoiThoaiChiTiet() {
  const { id } = useParams()
  const { data, error, loading, reload, refresh, setData } = useApi(`/api/conversations/${encodeURIComponent(id)}`)
  const c = data?.conversation
  const online = useLive((changed) => (changed === null || changed === id) && refresh())
  // Dựa trên dữ liệu mới nhất, không phải lúc bấm gửi: tin của khách có thể vừa tới.
  const update = (change) => setData((d) => ({ conversation: { ...d.conversation, ...change(d.conversation) } }))

  function onSent(message) {
    // 03: admin gửi vào hội thoại "Chưa trả lời" thì server chuyển sang "Đang tư vấn".
    update((c) => ({
      messages: withMessage(c, message),
      status: c.status === 'Chưa trả lời' ? 'Đang tư vấn' : c.status,
    }))
  }

  function onProposed({ proposal, message }) {
    update((c) => ({
      messages: withMessage(c, message),
      proposals: c.proposals.some((p) => p.id === proposal.id) ? c.proposals : [...c.proposals, proposal],
    }))
  }

  function onBooked(booking) {
    update((c) => ({
      proposals: c.proposals.map((p) => (p.id === booking.proposalId ? { ...p, bookingId: booking.id } : p)),
    }))
  }

  const latestRequest = c?.messages.findLast((m) => m.type === 'request')
  const pending = c?.proposals.find((p) => p.status === 'Chờ khách trả lời')
  const closed = c && (c.status === 'Đã chốt lịch' || c.status === 'Hoàn thành')

  return (
    <PageShell title={c ? `Hội thoại với ${c.customer.name}` : 'Hội thoại'}>
      <PageBand
        compact
        back={<BackLink to="/admin/hoi-thoai">Tất cả hội thoại</BackLink>}
        title={
          <span className="flex items-center gap-3">
            {c && (
              <Avatar size="lg" tone="gold">
                {c.customer.name.charAt(0)}
              </Avatar>
            )}
            <span className="min-w-0 break-words">{c ? c.customer.name : 'Hội thoại'}</span>
          </span>
        }
      >
        {c && (
          <p className="flex flex-wrap gap-2 pt-1" aria-live="polite">
            <Chip tone="brand">Đang hỏi về: {c.topic}</Chip>
            <Chip tone={STATUS_TONE[c.status]} dot>
              {c.status}
            </Chip>
          </p>
        )}
      </PageBand>
      <div className={`${CONTAINER} relative z-10 -mt-8 flex flex-1 flex-col gap-6 pb-12 md:pb-16`}>
        {loading ? (
          <LoadingState label="Đang tải hội thoại…" />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : (
          <div className="flex flex-col gap-6 xl:grid xl:grid-cols-12 xl:items-start">
            <section aria-labelledby="chat" className={`${CARD} flex min-w-0 flex-col gap-4 p-4 md:p-6 xl:col-span-7`}>
              <h2 id="chat" className="border-b border-line pb-3 text-2xl">
                Tin nhắn
              </h2>
              <LiveStatus online={online} />
              {c.messages.length === 0 ? (
                <EmptyState>Chưa có tin nhắn nào.</EmptyState>
              ) : (
                <ol
                  className="flex flex-col gap-4 rounded-2xl border border-line bg-sand-soft p-4 md:p-6"
                  aria-live="polite"
                >
                  {c.messages.map((m) => (
                    <Message key={m.id} m={m} proposals={c.proposals} />
                  ))}
                </ol>
              )}
              <MessageForm conversationId={c.id} label={`Tin nhắn gửi ${c.customer.name}`} onSent={onSent} />
            </section>

            <div className="flex min-w-0 flex-col gap-6 xl:col-span-5">
              {closed ? (
                <p className={`${CARD} p-4 md:p-6`}>
                  Hội thoại đang ở trạng thái {c.status}, không gửi đề xuất mới. Khi khách gửi yêu cầu đặt lịch khác,
                  hội thoại tự mở lại.
                </p>
              ) : pending ? (
                <section aria-labelledby="dang-cho" className={`${CARD} flex flex-col gap-3 p-4 md:p-6`}>
                  <h2 id="dang-cho" className="border-b border-line pb-3 text-2xl">
                    Đang chờ khách trả lời
                  </h2>
                  <p className="rounded-xl bg-sand-soft p-3 font-semibold">{slotText(pending)}.</p>
                  <p className="text-muted">Đề xuất chưa giữ lịch. Lịch chỉ được giữ khi khách đặt cọc thành công.</p>
                  <p className="text-muted">Khách trả lời thì mục này tự cập nhật.</p>
                </section>
              ) : (
                <ProposalForm
                  key={c.proposals.length}
                  conversationId={c.id}
                  latestRequest={latestRequest}
                  onProposed={onProposed}
                />
              )}
              <CreateBookingForm
                conversationId={c.id}
                proposals={c.proposals}
                messages={c.messages}
                onBooked={onBooked}
              />
            </div>
          </div>
        )}
      </div>
    </PageShell>
  )
}
