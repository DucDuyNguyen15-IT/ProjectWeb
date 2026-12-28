import { ActionButton } from './ui.jsx'
import { SilkBar, Skeleton } from './Loading.jsx'

// Ba trạng thái của mọi vùng có dữ liệu (CLAUDE.md): đang tải, lỗi + Thử lại, rỗng.

/** shape: khung xương theo bố cục sắp hiện (Loading.jsx). Không có shape (chưa biết sẽ hiện gì) → dải lụa kèm chữ. */
export function LoadingState({ label = 'Đang tải…', shape }) {
  if (shape)
    return (
      <div className="loading">
        <p role="status" className="sr-only">
          {label}
        </p>
        <Skeleton shape={shape} />
      </div>
    )
  return (
    <div className="loading flex flex-col items-center gap-4 py-8 text-center text-muted">
      <span aria-hidden="true" className="silk-star size-8" />
      <SilkBar />
      <p role="status">{label}</p>
    </div>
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
