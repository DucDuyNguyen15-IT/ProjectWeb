import { ActionButton, Spinner } from './ui.jsx'

// Ba trạng thái của mọi vùng có dữ liệu (CLAUDE.md): đang tải, lỗi + Thử lại, rỗng.

export function LoadingState({ label = 'Đang tải…' }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-8 text-center text-muted">
      <Spinner />
      {label}
    </p>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
      <p className="font-semibold text-danger">{error?.message ?? 'Có lỗi xảy ra.'}</p>
      <ActionButton onClick={onRetry}>Thử lại</ActionButton>
    </div>
  )
}

export function EmptyState({ children }) {
  return <p className="py-8 text-center text-muted">{children}</p>
}
