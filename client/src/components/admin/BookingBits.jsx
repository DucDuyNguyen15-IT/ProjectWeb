import { dayText, formatMoney } from '../booking/shared.jsx'

/** Booking đang chờ ai làm gì, nhìn từ phía studio. */
export function waitingFor(b) {
  if (b.heldAmount > 0)
    return b.status === 'Chờ cọc 30%' ? 'Cần đổi giờ để dùng cọc đang giữ' : 'Cần liên hệ khách để hoàn tiền'
  if (b.status === 'Chờ cọc 30%') return `Chờ khách cọc ${formatMoney(b.deposit)}`
  if (b.status === 'Đã hủy')
    return b.paidAmount > 0 ? `Đã thu ${formatMoney(b.paidAmount)}, cần thống nhất với khách` : 'Đã hủy, không còn việc'
  if (b.status === 'Hoàn thành') return 'Khách đã nhận ảnh'
  if (b.paidAmount < b.price) return `Chờ khách trả nốt ${formatMoney(b.price - b.paidAmount)}`
  return b.finalLink ? 'Chờ khách nhận ảnh' : 'Studio cần gửi link file ảnh'
}

/** Ngày chụp dạng tờ lịch. */
export function DateTile({ date, className = '' }) {
  const [year, month, day] = date.split('-')
  return (
    <span
      className={`flex w-24 flex-none flex-col items-center self-start overflow-hidden rounded-2xl border border-line bg-paper text-center text-ink ${className}`}
    >
      <span className="w-full bg-brand py-1 text-sm font-semibold text-on-brand">
        {dayText(date).replace(/ \d.*$/, '')}
      </span>
      <span className="pt-1 font-serif text-4xl">{day}</span>
      <span className="pb-2 text-sm text-muted">
        {month}/{year}
      </span>
    </span>
  )
}

/** Đã thu bao nhiêu trên tổng giá. */
export function PaidBar({ booking: b }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="flex flex-wrap justify-between gap-x-3">
        <span>
          Đã thu <strong>{formatMoney(b.paidAmount)}</strong>
        </span>
        <span className="text-muted">/ {formatMoney(b.price)}</span>
      </span>
      <span
        role="progressbar"
        aria-label={`Đã thu của ${b.id}`}
        aria-valuemin={0}
        aria-valuemax={b.price}
        aria-valuenow={b.paidAmount}
        className="h-3 overflow-hidden rounded-full bg-sand"
      >
        {/* Bề rộng tính từ dữ liệu nên phải dùng style. */}
        <span className="block h-full bg-success" style={{ width: `${(b.paidAmount / b.price) * 100}%` }} />
      </span>
    </span>
  )
}
