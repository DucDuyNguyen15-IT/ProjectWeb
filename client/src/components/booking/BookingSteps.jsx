import { Check } from '../Icons.jsx'
import { formatMoney } from './shared.jsx'

/** Việc khách cần làm tiếp, suy từ trạng thái và số tiền server trả về. Đã xong hoặc đã hủy → null. */
export function nextStep(b) {
  if (b.status === 'Chờ cọc 30%') return `Cọc ${formatMoney(b.deposit)} để studio giữ lịch.`
  if (b.status !== 'Đã đặt lịch') return null
  if (b.paidAmount < b.price)
    return `Sau buổi chụp, chọn ảnh rồi trả phần còn lại ${formatMoney(b.price - b.paidAmount)}.`
  return b.finalLink ? 'Studio đã gửi link file, bạn vào nhận ảnh.' : 'Nhận ảnh khi studio gửi link file.'
}

/** Booking đang ở đâu trong 4 bước. Bước xong có dấu tích kèm chữ cho trình đọc màn hình. */
export function BookingSteps({ booking: b }) {
  if (b.status === 'Đã hủy') return null
  const finished = b.status === 'Hoàn thành'
  const steps = [
    ['Thống nhất lịch', true],
    ['Cọc 30%', finished || b.paidAmount >= b.deposit],
    ['Trả phần còn lại', finished || b.paidAmount >= b.price],
    ['Nhận ảnh', finished],
  ]
  const current = steps.findIndex(([, done]) => !done)
  return (
    <ol aria-label="Tiến trình" className="grid gap-3 md:grid-cols-4">
      {steps.map(([label, done], i) => (
        <li
          key={label}
          aria-current={i === current ? 'step' : undefined}
          className={`flex items-center gap-3 border-l-4 pl-3 md:border-t-4 md:border-l-0 md:pt-3 md:pl-0 ${
            done ? 'border-success' : i === current ? 'border-brand' : 'border-line'
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex size-8 flex-none items-center justify-center rounded-full text-sm font-semibold ${
              done ? 'bg-success-soft text-success' : i === current ? 'bg-brand text-on-brand' : 'bg-sand text-ink'
            }`}
          >
            {done ? <Check size="size-4" /> : i + 1}
          </span>
          <span className={i === current ? 'font-semibold' : done ? '' : 'text-muted'}>
            {label}
            {done && <span className="sr-only"> (đã xong)</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}
