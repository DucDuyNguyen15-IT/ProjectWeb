import { useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'
import { ActionButton, ButtonLink, Chip } from '../ui.jsx'
import { EmptyState } from '../DataState.jsx'
import { STATUS_TONE, dateVN, timeOf } from './format.js'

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
    <div className="flex w-full flex-col gap-4 rounded-2xl border-2 border-brand/40 bg-paper p-4 shadow-card md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <strong className="font-serif text-lg text-ink">
          Đề xuất lịch ngày <span className="whitespace-nowrap">{dateVN(proposal.date)}</span>
        </strong>
        <Chip tone={STATUS_TONE[proposal.status]} dot>
          {proposal.status}
        </Chip>
      </div>
      <dl className="grid gap-3 md:grid-cols-2">
        {makeup && (
          <div className="rounded-xl bg-sand-soft p-3">
            <dt className="text-sm text-muted">Makeup</dt>
            <dd className="font-semibold text-ink">
              <span className="whitespace-nowrap">
                {makeup.start}–{makeup.end}
              </span>{' '}
              với {makeup.staffName}
            </dd>
          </div>
        )}
        <div className="rounded-xl bg-sand-soft p-3">
          <dt className="text-sm text-muted">Chụp</dt>
          <dd className="font-semibold text-ink">
            <span className="whitespace-nowrap">
              {shoot.start}–{shoot.end}
            </span>{' '}
            với {shoot.staffName}, {shoot.roomName}
          </dd>
        </div>
      </dl>
      {pending && (
        <>
          <p className="text-muted">Đề xuất chưa giữ lịch. Lịch chỉ được giữ sau khi bạn đặt cọc 30% thành công.</p>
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
        <p className="text-ink-soft">
          Studio sẽ tạo booking cho bạn. Lịch được giữ sau khi bạn đặt cọc 30% thành công.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

/** Tin nhắn trong hội thoại: text, request (G3), proposal (G6). Tin của khách nằm bên phải. */
export function Thread({ conversation, onAnswered }) {
  if (conversation.messages.length === 0)
    return <EmptyState art="bouquet">Chưa có tin nhắn nào. Hãy gửi câu hỏi cho studio.</EmptyState>
  const proposals = Object.fromEntries(conversation.proposals.map((p) => [p.id, p]))

  return (
    <ol className="flex flex-col gap-4 rounded-2xl border border-line bg-sand-soft p-4 md:p-6" aria-live="polite">
      {conversation.messages.map((m) => {
        const mine = m.sender.role === 'customer'
        const proposal = m.type === 'proposal' ? proposals[m.proposalId] : null
        return (
          <li key={m.id} className={`appear flex flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
            <span className="px-1 text-sm text-muted">
              {m.sender.name} · <span className="whitespace-nowrap">{timeOf(m.sentAt)}</span>
            </span>
            {proposal ? (
              <ProposalCard conversationId={conversation.id} proposal={proposal} onAnswered={onAnswered} />
            ) : (
              <div
                className={`flex max-w-full flex-col gap-1 rounded-2xl px-4 py-3 shadow-card md:max-w-4/5 ${
                  mine ? 'rounded-br-sm bg-ink text-paper' : 'rounded-bl-sm border border-line bg-paper text-ink-soft'
                }`}
              >
                {m.type === 'request' && (
                  <strong className={mine ? 'text-gold-light' : 'text-ink'}>Yêu cầu đặt lịch</strong>
                )}
                <p className="break-words">{m.text}</p>
                {m.requestDetails?.note && <p className="break-words">Ghi chú: {m.requestDetails.note}</p>}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
