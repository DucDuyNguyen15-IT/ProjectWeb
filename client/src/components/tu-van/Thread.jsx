import { useLayoutEffect, useRef, useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'
import { ActionButton, ButtonLink, Chip } from '../ui.jsx'
import { EmptyState } from '../DataState.jsx'
import { dayText } from '../booking/shared.jsx'
import { STATUS_TONE, timeOf } from './format.js'

/** Thẻ đề xuất lịch (G6): khách Đồng ý / Từ chối khi đề xuất còn "Chờ khách trả lời". */
function ProposalCard({ conversationId, proposal, onAnswered }) {
  const request = useRequest()
  const [busy, setBusy] = useState(null) // 'accept' | 'decline' khi đang gửi
  const [error, setError] = useState(null)
  const { makeup, shoot } = proposal
  const pending = proposal.status === 'Chờ khách trả lời'

  async function answer(value) {
    setBusy(value)
    setError(null)
    try {
      onAnswered(
        await request(`/api/conversations/${conversationId}/proposals/${proposal.id}/answer`, {
          method: 'POST',
          body: { answer: value },
        }),
      )
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl border border-line-strong bg-paper p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>Đề xuất lịch {dayText(proposal.date)}</strong>
        <Chip tone={STATUS_TONE[proposal.status]} dot>
          {proposal.status}
        </Chip>
      </div>
      <dl className="grid gap-1 md:grid-cols-2">
        {makeup && (
          <div>
            <dt className="text-muted">Makeup</dt>
            <dd>
              {makeup.start}–{makeup.end} với {makeup.staffName}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-muted">Chụp</dt>
          <dd>
            {shoot.start}–{shoot.end} với {shoot.staffName}, {shoot.roomName}
          </dd>
        </div>
      </dl>
      {pending && (
        <>
          <p className="text-muted">Lịch chỉ được giữ sau khi bạn cọc 30% thành công.</p>
          <div className="flex flex-wrap gap-3">
            <ActionButton variant="primary" busy={busy === 'accept'} disabled={!!busy} onClick={() => answer('accept')}>
              Đồng ý
            </ActionButton>
            <ActionButton busy={busy === 'decline'} disabled={!!busy} onClick={() => answer('decline')}>
              Từ chối
            </ActionButton>
          </div>
        </>
      )}
      {proposal.bookingId && (
        <ButtonLink to={`/lich-chup/${encodeURIComponent(proposal.bookingId)}`} className="self-start">
          Xem booking {proposal.bookingId}
        </ButtonLink>
      )}
      {proposal.status === 'Đã đồng ý' && !proposal.bookingId && (
        <p>Chờ studio tạo booking. Lịch chỉ được giữ sau khi bạn cọc 30% thành công.</p>
      )}
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Tin nhắn trong hội thoại: text, request (G3), proposal (G6). Tin của khách nằm bên phải.
 * Khung cuộn riêng (index.css .chat-log): mở ra ở tin mới nhất và đi theo tin mới, trừ khi khách đang đọc tin cũ.
 */
export function Thread({ conversation, onAnswered }) {
  const { messages } = conversation
  const box = useRef(null)
  const last = messages.at(-1)
  const seen = useRef(null)
  // Tin cuối lúc khách rời đáy khung; null = đang ở đáy.
  const [leftAt, setLeftAt] = useState(null)
  const toEnd = () => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }
  useLayoutEffect(() => {
    const justSent = last && last.id !== seen.current && last.sender.role === 'customer'
    seen.current = last?.id
    if (leftAt === null || justSent) toEnd()
  }, [conversation, last, leftAt])

  if (messages.length === 0) return <EmptyState>Nhắn cho studio để hỏi về gói chụp, giá và lịch trống.</EmptyState>
  const proposals = Object.fromEntries(conversation.proposals.map((p) => [p.id, p]))
  const pendingMessage = messages.find((m) => proposals[m.proposalId]?.status === 'Chờ khách trả lời')

  function onScroll(e) {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
    const atEnd = scrollHeight - scrollTop - clientHeight < 24
    setLeftAt((was) => (atEnd ? null : (was ?? last.id)))
  }

  return (
    <div className="flex flex-col gap-3">
      {pendingMessage && pendingMessage !== last && (
        <ActionButton
          className="self-start"
          onClick={() => document.getElementById(pendingMessage.id).scrollIntoView({ block: 'nearest' })}
        >
          Xem đề xuất đang chờ
        </ActionButton>
      )}
      <div ref={box} onScroll={onScroll} role="log" aria-label="Tin nhắn" tabIndex={0} className="chat-log">
        <ol className="flex flex-col gap-4">
          {conversation.messages.map((m) => {
            const mine = m.sender.role === 'customer'
            const proposal = m.type === 'proposal' ? proposals[m.proposalId] : null
            return (
              <li key={m.id} id={m.id} className={`appear flex flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
                <span className="text-sm text-muted">
                  {mine ? 'Bạn' : m.sender.name} · {timeOf(m.sentAt)}
                </span>
                {proposal ? (
                  <ProposalCard conversationId={conversation.id} proposal={proposal} onAnswered={onAnswered} />
                ) : (
                  <div
                    className={`flex max-w-full flex-col gap-1 rounded-2xl px-4 py-3 text-ink-soft md:max-w-4/5 ${
                      mine ? 'rounded-br-sm bg-sand' : 'rounded-bl-sm bg-brand-soft'
                    }`}
                  >
                    <p className="break-words whitespace-pre-line">{m.text}</p>
                    {m.requestDetails?.note && (
                      <p className="break-words whitespace-pre-line">Ghi chú: {m.requestDetails.note}</p>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>
      {leftAt !== null && leftAt !== last.id && (
        <ActionButton className="appear self-center" onClick={toEnd}>
          Xem tin mới
        </ActionButton>
      )}
    </div>
  )
}
