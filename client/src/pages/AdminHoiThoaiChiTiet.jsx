import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { PageShell } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
import { ActionButton, Avatar, Chip, CARD, CONTAINER } from '../components/ui.jsx'
import { STATUS_TONE, formatDateTime, slotText } from '../components/hoi-thoai/admin.jsx'
import { LiveStatus } from '../components/tu-van/LiveStatus.jsx'
import { withMessage } from '../components/tu-van/format.js'
import ProposalForm from '../components/hoi-thoai/ProposalForm.jsx'
import CreateBookingForm from '../components/hoi-thoai/CreateBookingForm.jsx'

const validateReply = ({ text }) => {
  const t = text.trim()
  if (!t) return { text: 'Nhập nội dung tin nhắn.' }
  if (t.length > 1000) return { text: 'Tin nhắn tối đa 1000 ký tự.' }
  return {}
}

/** Tin nhắn trong chat; tin request / proposal có thêm thẻ chi tiết. */
function Message({ m, proposals }) {
  const studio = m.sender.role === 'admin'
  const proposal = m.proposalId && proposals.find((p) => p.id === m.proposalId)
  return (
    <li className={`appear flex flex-col gap-1 ${studio ? 'items-end' : 'items-start'}`}>
      <div
        className={`flex max-w-full flex-col gap-2 rounded-2xl px-4 py-3 text-ink-soft md:max-w-4/5 ${studio ? 'rounded-br-sm bg-brand-soft' : 'rounded-bl-sm bg-sand'}`}
      >
        {m.type === 'request' && <strong>Yêu cầu đặt lịch</strong>}
        {m.type === 'proposal' && <strong>Đề xuất lịch</strong>}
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
      <p className="text-sm text-muted">
        {m.sender.name} · {formatDateTime(m.sentAt)}
      </p>
    </li>
  )
}

function ReplyForm({ conversationId, customerName, onSent }) {
  const send = useRequest()
  const [text, setText] = useState('')
  const { errors, formError, submitting, submit } = useFormErrors({ text }, validateReply)

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: 'POST',
        body: { text: text.trim() },
      })
    })
    if (ok) {
      setText('')
      onSent(answer.message)
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3 border-t border-line pt-4">
      {formError && (
        <p role="alert" className="font-semibold text-danger">
          {formError}
        </p>
      )}
      <TextField
        id="text"
        label={`Tin nhắn gửi ${customerName}`}
        maxLength={1000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={errors.text}
      />
      <ActionButton type="submit" variant="primary" busy={submitting} className="self-start">
        {submitting ? 'Đang gửi…' : 'Gửi'}
      </ActionButton>
    </form>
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
      <div className={`${CONTAINER} flex flex-col gap-6 py-8 md:py-12`}>
        <p>
          <Link to="/admin/hoi-thoai" className="inline-flex min-h-11 items-center font-semibold text-brand underline">
            ← Tất cả hội thoại
          </Link>
        </p>
        {loading ? (
          <>
            <h1 className="text-3xl xl:text-5xl">Hội thoại</h1>
            <LoadingState shape="chat" label="Đang tải hội thoại…" />
          </>
        ) : error ? (
          <>
            <h1 className="text-3xl xl:text-5xl">Hội thoại</h1>
            <ErrorState error={error} onRetry={reload} />
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <h1 className="flex items-center gap-3 text-3xl xl:text-5xl">
                <Avatar size="lg">{c.customer.name.charAt(0)}</Avatar>
                <span className="min-w-0 break-words">{c.customer.name}</span>
              </h1>
              <p className="flex flex-wrap gap-2" aria-live="polite">
                <Chip tone="brand">Đang hỏi về: {c.topic}</Chip>
                <Chip tone={STATUS_TONE[c.status]} dot>
                  {c.status}
                </Chip>
              </p>
            </div>

            <div className="flex flex-col gap-6 xl:grid xl:grid-cols-12 xl:items-start">
              <section
                aria-labelledby="chat"
                className={`${CARD} flex min-w-0 flex-col gap-4 p-4 md:p-6 xl:col-span-7`}
              >
                <h2 id="chat" className="text-2xl">
                  Chat với {c.customer.name}
                </h2>
                <LiveStatus online={online} />
                {c.messages.length === 0 ? (
                  <EmptyState>Chưa có tin nhắn nào.</EmptyState>
                ) : (
                  <ol className="flex flex-col gap-4" aria-live="polite">
                    {c.messages.map((m) => (
                      <Message key={m.id} m={m} proposals={c.proposals} />
                    ))}
                  </ol>
                )}
                <ReplyForm conversationId={c.id} customerName={c.customer.name} onSent={onSent} />
              </section>

              <div className="flex min-w-0 flex-col gap-6 xl:col-span-5">
                {closed ? (
                  <p className={`${CARD} p-4 md:p-6`}>
                    Hội thoại đang ở trạng thái {c.status}, không gửi đề xuất mới. Khi khách gửi yêu cầu đặt lịch khác,
                    hội thoại tự mở lại.
                  </p>
                ) : pending ? (
                  <section aria-labelledby="dang-cho" className={`${CARD} flex flex-col gap-2 p-4 md:p-6`}>
                    <h2 id="dang-cho" className="text-2xl">
                      Đang chờ khách trả lời
                    </h2>
                    <p>{slotText(pending)}.</p>
                    <p className="text-muted">Đề xuất chưa giữ lịch. Lịch chỉ được giữ khi khách đặt cọc thành công.</p>
                    <p>Khách trả lời thì mục này tự cập nhật.</p>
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
          </>
        )}
      </div>
    </PageShell>
  )
}
