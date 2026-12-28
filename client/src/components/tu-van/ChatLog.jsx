import { useLayoutEffect, useRef, useState } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'
import { ActionButton } from '../ui.jsx'
import { EmptyState } from '../DataState.jsx'
import { timeOf } from './format.js'

/** Bong bóng một tin. Tin của studio màu brand-soft, của khách màu sand; children: phần thêm dưới chữ. */
export function Bubble({ m, mine, children }) {
  const color = m.sender.role === 'customer' ? 'bg-sand' : 'bg-brand-soft'
  return (
    <div
      className={`flex max-w-full flex-col gap-1 rounded-2xl px-4 py-3 text-ink-soft md:max-w-4/5 ${color} ${
        mine ? 'rounded-br-sm' : 'rounded-bl-sm'
      }`}
    >
      <p className="break-words whitespace-pre-line">{m.text}</p>
      {m.requestDetails?.note && <p className="break-words whitespace-pre-line">Ghi chú: {m.requestDetails.note}</p>}
      {children}
    </div>
  )
}

/**
 * Danh sách tin nhắn, dùng chung cho khách và quản lý; tin của phía người đang xem nằm bên phải.
 * Khung cuộn riêng (index.css .chat-log): mở ra ở tin mới nhất và đi theo tin mới, trừ khi đang đọc tin cũ.
 * children(m, mine): cách vẽ một tin. empty: câu hiện khi chưa có tin. className: thêm cho khung cuộn.
 */
export function ChatLog({ conversation, empty, className = '', children }) {
  const { user } = useAuth()
  const { messages } = conversation
  const box = useRef(null)
  const last = messages.at(-1)
  const seen = useRef(null)
  // Tin cuối lúc người xem rời đáy khung; null = đang ở đáy.
  const [leftAt, setLeftAt] = useState(null)
  const toEnd = () => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }
  useLayoutEffect(() => {
    const justSent = last && last.id !== seen.current && last.sender.id === user.id
    seen.current = last?.id
    if (leftAt === null || justSent) toEnd()
  }, [conversation, last, leftAt, user.id])

  if (messages.length === 0) return <EmptyState>{empty}</EmptyState>

  function onScroll(e) {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
    const atEnd = scrollHeight - scrollTop - clientHeight < 24
    setLeftAt((was) => (atEnd ? null : (was ?? last.id)))
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={box}
        onScroll={onScroll}
        role="log"
        aria-label="Tin nhắn"
        tabIndex={0}
        className={`chat-log ${className}`}
      >
        <ol className="flex flex-col gap-4">
          {messages.map((m) => {
            const mine = m.sender.role === user.role
            return (
              <li key={m.id} id={m.id} className={`appear flex flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
                <span className="text-sm text-muted">
                  {m.sender.id === user.id ? 'Bạn' : m.sender.name} · {timeOf(m.sentAt)}
                </span>
                {children(m, mine)}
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
