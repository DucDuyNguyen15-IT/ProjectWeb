import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import { PageShell } from '../components/layout.jsx'
import { ActionButton, CARD, CONTAINER, Chip } from '../components/ui.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { Thread } from '../components/tu-van/Thread.jsx'
import { MessageForm } from '../components/tu-van/MessageForm.jsx'
import { RequestForm } from '../components/tu-van/RequestForm.jsx'
import { LiveStatus } from '../components/tu-van/LiveStatus.jsx'
import { STATUS_TONE, withMessage } from '../components/tu-van/format.js'
import { scrollToId } from '../utils/scroll.js'

/** /tu-van — khách chat với studio (G3), gửi yêu cầu đặt lịch (G3), trả lời đề xuất (G6). */
export default function TuVan() {
  // Mỗi khách có đúng một hội thoại: lấy id từ danh sách, rồi mới tải chi tiết.
  const list = useApi('/api/conversations')
  const id = list.data?.conversations[0]?.id ?? null
  const detail = useApi(id && `/api/conversations/${id}`)
  const c = detail.data?.conversation

  const pending = c?.proposals.find((p) => p.status === 'Chờ khách trả lời')

  // Chỉ để biết booking nào còn chờ cọc; tải lỗi thì thẻ lịch vẫn có link xem booking.
  const bookings = useApi('/api/bookings')
  const online = useLive(() => {
    detail.refresh()
    bookings.refresh()
  })

  // Dựa trên dữ liệu mới nhất, không phải lúc bấm gửi: tin của studio có thể vừa tới.
  const update = (change) => detail.setData((d) => ({ conversation: { ...d.conversation, ...change(d.conversation) } }))
  const addMessage = (message) => update((c) => ({ messages: withMessage(c, message) }))
  // 03: yêu cầu mới mở lại hội thoại đã chốt hoặc đã xong.
  const addRequest = (message) =>
    update((c) => ({
      status: c.status === 'Đã chốt lịch' || c.status === 'Hoàn thành' ? 'Đang tư vấn' : c.status,
      messages: withMessage(c, message),
    }))
  // answer trả {proposal, conversation: {id, status}}: thay đề xuất và trạng thái hội thoại.
  const applyAnswer = ({ proposal, conversation }) =>
    update((c) => ({
      status: conversation.status,
      proposals: c.proposals.map((p) => (p.id === proposal.id ? proposal : p)),
    }))

  let body
  if (list.loading || detail.loading) body = <LoadingState shape="chat" label="Đang tải hội thoại…" />
  else if (list.error) body = <ErrorState error={list.error} onRetry={list.reload} />
  else if (!id) body = <EmptyState>Bạn chưa có hội thoại nào với studio.</EmptyState>
  else if (detail.error) body = <ErrorState error={detail.error} onRetry={detail.reload} />
  else if (!c) body = <LoadingState shape="chat" label="Đang tải hội thoại…" />
  else
    body = (
      <div className="grid gap-6 xl:grid-cols-3 xl:items-start">
        <section aria-labelledby="chat" className={`${CARD} flex min-w-0 flex-col gap-4 p-4 md:p-6 xl:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h2 id="chat" className="min-w-0 text-xl break-words xl:text-2xl">
              <span className="sr-only">Chat về </span>
              {c.topic}
            </h2>
            {/* Khách chưa nhắn gì thì "Chưa trả lời" không có nghĩa. */}
            {c.messages.length > 0 && (
              <Chip tone={STATUS_TONE[c.status]} dot>
                {c.status}
              </Chip>
            )}
          </div>
          <LiveStatus online={online} />
          <Thread conversation={c} bookings={bookings.data?.bookings} onAnswered={applyAnswer} />
          <MessageForm conversationId={c.id} label="Tin nhắn cho studio" onSent={addMessage} />
        </section>
        <RequestForm
          conversationId={c.id}
          onSent={addRequest}
          secondary={Boolean(pending)}
          waiting={!pending && c.status !== 'Đã chốt lịch'}
        />
      </div>
    )

  return (
    <PageShell title="Tư vấn với studio">
      <div className={`${CONTAINER} flex flex-col gap-6 py-8 md:py-12`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl xl:text-5xl">Tư vấn</h1>
          {/* Dưới 1280 form nằm sau khung chat: lối đi thẳng tới form. */}
          {c && (
            <ActionButton className="xl:hidden" onClick={() => scrollToId('yeu-cau')}>
              Đặt lịch
            </ActionButton>
          )}
        </div>
        {body}
      </div>
    </PageShell>
  )
}
