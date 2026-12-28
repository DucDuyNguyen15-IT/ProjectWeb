import { useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'
import { ActionButton, ButtonLink, Chip } from '../ui.jsx'
import { dayText, formatMoney } from '../booking/shared.jsx'
import { Bubble, ChatLog } from './ChatLog.jsx'
import { STATUS_TONE } from './format.js'

/** Thẻ đề xuất lịch (G6): khách Đồng ý / Từ chối khi đề xuất còn "Chờ khách trả lời". */
function ProposalCard({ conversationId, proposal, booking, onAnswered }) {
  const request = useRequest()
  const [busy, setBusy] = useState(null) // 'accept' | 'decline' khi đang gửi
  const [error, setError] = useState(null)
  const { makeup, shoot } = proposal
  const pending = proposal.status === 'Chờ khách trả lời'
  const toPay = booking?.status === 'Chờ cọc 30%' && booking.heldAmount === 0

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
        <strong>
          {proposal.bookingId ? 'Lịch chụp' : 'Đề xuất lịch'} {dayText(proposal.date)}
        </strong>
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
      {toPay && <p>Studio đã xác nhận. Cọc 30% để giữ lịch này.</p>}
      {proposal.bookingId && (
        <ButtonLink to={`/lich-chup/${encodeURIComponent(proposal.bookingId)}`} className="self-start">
          {toPay ? `Đặt cọc ${formatMoney(booking.deposit)}` : `Xem booking ${proposal.bookingId}`}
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

/** Khung chat của khách: tin nhắn (ChatLog), đề xuất lịch hiện thành thẻ để trả lời (G6). */
export function Thread({ conversation, bookings = [], onAnswered }) {
  const { messages } = conversation
  const proposals = Object.fromEntries(conversation.proposals.map((p) => [p.id, p]))
  const pendingMessage = messages.find((m) => proposals[m.proposalId]?.status === 'Chờ khách trả lời')

  return (
    <div className="flex flex-col gap-3">
      {pendingMessage && pendingMessage !== messages.at(-1) && (
        <ActionButton
          className="self-start"
          onClick={() => document.getElementById(pendingMessage.id).scrollIntoView({ block: 'nearest' })}
        >
          Xem đề xuất đang chờ
        </ActionButton>
      )}
      <ChatLog conversation={conversation} empty="Nhắn cho studio để hỏi về gói chụp, giá và lịch trống.">
        {(m, mine) => {
          const proposal = m.type === 'proposal' && proposals[m.proposalId]
          return proposal ? (
            <ProposalCard
              conversationId={conversation.id}
              proposal={proposal}
              booking={bookings.find((b) => b.id === proposal.bookingId)}
              onAnswered={onAnswered}
            />
          ) : (
            <Bubble m={m} mine={mine} />
          )
        }}
      </ChatLog>
    </div>
  )
}
