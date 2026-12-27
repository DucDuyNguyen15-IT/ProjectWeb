import { ART } from './art.js'
import { ActionButton, CARD, Spinner } from './ui.jsx'

// Ba trạng thái của mọi vùng có dữ liệu (CLAUDE.md): đang tải, lỗi + Thử lại, rỗng.

export function LoadingState({ label = 'Đang tải…' }) {
  return (
    <p role="status" className={`${CARD} flex items-center justify-center gap-3 px-6 py-8 text-center text-muted`}>
      <span
        aria-hidden="true"
        className="inline-flex size-8 flex-none items-center justify-center rounded-full bg-sand text-brand"
      >
        <Spinner />
      </span>
      {label}
    </p>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className={`${CARD} flex flex-col items-center gap-4 border-danger/30 px-6 py-8 text-center`}>
      <p className="font-semibold text-danger">{error?.message ?? 'Có lỗi xảy ra.'}</p>
      <ActionButton onClick={onRetry}>Thử lại</ActionButton>
    </div>
  )
}

export function EmptyState({ art, children }) {
  return (
    <div className={`${CARD} flex flex-col items-center gap-3 px-6 py-8 text-center`}>
      {art && ART[art] && <img src={ART[art]} alt="" aria-hidden="true" className="empty-art" />}
      <p className="max-w-md text-muted">{children}</p>
    </div>
  )
}
