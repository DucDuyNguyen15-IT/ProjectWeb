import { useState } from 'react'
import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import kyYeu from '../assets/img/ky-yeu.jpg'
import chanDung from '../assets/img/chan-dung.jpg'
import totNghiep from '../assets/img/tot-nghiep.jpg'
import PhotoPage from '../components/PhotoPage.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { Avatar, Chip, CARD } from '../components/ui.jsx'
import { BackLink } from '../components/booking/shared.jsx'
import { STATUS_TONE, slotText } from '../components/hoi-thoai/admin.jsx'
import { Bubble, ChatLog } from '../components/tu-van/ChatLog.jsx'
import { LiveStatus } from '../components/tu-van/LiveStatus.jsx'
import { MessageForm } from '../components/tu-van/MessageForm.jsx'
import { withMessage } from '../components/tu-van/format.js'
import PendingRequest from '../components/hoi-thoai/PendingRequest.jsx'
import ProposalForm from '../components/hoi-thoai/ProposalForm.jsx'
import CreateBookingForm from '../components/hoi-thoai/CreateBookingForm.jsx'

/** Ảnh banner theo dịch vụ khách hỏi (chỉ trang trí). */
function topicPhoto(topic) {
  if (topic.includes('Kỷ yếu')) return kyYeu
  return topic.includes('Chân dung') ? chanDung : totNghiep
}

// G4 (trả lời), G5 (xác nhận giờ khách chọn, hoặc kiểm tra trùng + đề xuất giờ khác), G6 (tạo booking khi khách đã đồng ý).
export default function AdminHoiThoaiChiTiet() {
  const { id } = useParams()
  const { data, error, loading, reload, refresh, setData } = useApi(`/api/conversations/${encodeURIComponent(id)}`)
  const c = data?.conversation
  // Yêu cầu đang chờ, server xếp sẵn thợ và phòng. Lịch đổi vì khách khác cọc thì cũng phải tính lại, nên luôn tải lại.
  const request = useApi(`/api/conversations/${encodeURIComponent(id)}/pending-request`)
  const waiting = request.data?.pending
  const [otherFor, setOtherFor] = useState(null) // id yêu cầu mà quản lý muốn đề xuất giờ khác
  const online = useLive((changed) => {
    request.refresh()
    if (changed === null || changed === id) refresh()
  })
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
    request.refresh()
    update((c) => ({
      messages: withMessage(c, message),
      proposals: c.proposals.some((p) => p.id === proposal.id) ? c.proposals : [...c.proposals, proposal],
    }))
  }

  function onConfirmed({ proposal, message }) {
    request.setData({ pending: null })
    update((c) => ({
      status: 'Đã chốt lịch',
      messages: withMessage(c, message),
      proposals: [
        ...c.proposals
          .filter((p) => p.id !== proposal.id)
          .map((p) => (p.status === 'Chờ khách trả lời' ? { ...p, status: 'Đã từ chối' } : p)),
        proposal,
      ],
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
    <PhotoPage
      title={c ? `Hội thoại với ${c.customer.name}` : 'Hội thoại'}
      heading={
        c ? (
          <span className="flex items-center gap-3">
            <Avatar size="lg">{c.customer.name.charAt(0)}</Avatar>
            <span className="min-w-0 break-words">{c.customer.name}</span>
          </span>
        ) : (
          'Hội thoại'
        )
      }
      photo={c && topicPhoto(c.topic)}
      back={
        <BackLink to="/admin/hoi-thoai" light>
          Tất cả hội thoại
        </BackLink>
      }
      banner={
        c && (
          <p className="flex flex-wrap gap-2" aria-live="polite">
            <Chip tone="brand">Đang hỏi về: {c.topic}</Chip>
            <Chip tone={STATUS_TONE[c.status]} dot>
              {c.status}
            </Chip>
          </p>
        )
      }
    >
      {loading ? (
        <LoadingState shape="chat" label="Đang tải hội thoại…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <div className="flex flex-col gap-6 xl:grid xl:grid-cols-12 xl:items-start">
          <section
            aria-labelledby="chat"
            className={`${CARD} flex min-w-0 flex-col gap-4 p-4 md:p-6 xl:sticky xl:top-6 xl:col-span-7`}
          >
            <h2 id="chat" className="sr-only">
              Chat với {c.customer.name}
            </h2>
            <LiveStatus online={online} />
            <ChatLog conversation={c} empty="Chưa có tin nhắn nào." className="under-banner">
              {(m, mine) => {
                const proposal = c.proposals.find((p) => p.id === m.proposalId)
                return (
                  <Bubble m={m} mine={mine}>
                    {proposal && (
                      <Chip tone={STATUS_TONE[proposal.status]} dot className="self-start">
                        {proposal.status}
                      </Chip>
                    )}
                  </Bubble>
                )
              }}
            </ChatLog>
            <MessageForm conversationId={c.id} label={`Tin nhắn gửi ${c.customer.name}`} onSent={onSent} />
          </section>

          <div className="flex min-w-0 flex-col gap-6 xl:col-span-5">
            {request.loading ? (
              <LoadingState shape="lines" label="Đang tìm thợ và phòng…" />
            ) : request.error ? (
              <ErrorState error={request.error} onRetry={request.reload} />
            ) : waiting && otherFor !== waiting.messageId ? (
              <PendingRequest
                key={waiting.messageId}
                conversationId={c.id}
                pending={waiting}
                onConfirmed={onConfirmed}
                onFailed={request.refresh}
                onOther={() => setOtherFor(waiting.messageId)}
              />
            ) : closed ? (
              <p className={`${CARD} p-4 md:p-6`}>Chưa gửi được đề xuất mới: chờ khách gửi yêu cầu khác.</p>
            ) : pending && !waiting ? (
              <section aria-labelledby="dang-cho" className={`${CARD} flex flex-col gap-2 p-4 md:p-6`}>
                <h2 id="dang-cho" className="text-2xl">
                  Đang chờ khách trả lời
                </h2>
                <p>{slotText(pending)}.</p>
                <p className="text-muted">Lịch chỉ được giữ khi khách cọc 30% thành công.</p>
              </section>
            ) : (
              <ProposalForm
                key={c.proposals.length}
                conversationId={c.id}
                latestRequest={latestRequest}
                slot={waiting?.slot}
                onBack={waiting ? () => setOtherFor(null) : undefined}
                onProposed={onProposed}
              />
            )}
            {/* Đang có yêu cầu chờ thì xác nhận là có booking luôn, chưa cần bước tạo booking riêng. */}
            {(!waiting || c.proposals.some((p) => p.bookingId)) && (
              <CreateBookingForm
                conversationId={c.id}
                proposals={c.proposals}
                messages={c.messages}
                onBooked={onBooked}
              />
            )}
          </div>
        </div>
      )}
    </PhotoPage>
  )
}
