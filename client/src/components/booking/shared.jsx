import { Link } from 'react-router'
import { Chip } from '../ui.jsx'
import { formatDate, formatMoney } from '../hoi-thoai/admin.jsx'

// Phần dùng chung của G7–G11 (booking, thanh toán, việc, ảnh). Chữ trạng thái đúng như contract 05–10;
// màu chỉ để nhìn nhanh, chữ luôn hiện.

export const BOOKING_STATUSES = ['Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy']

const TONE = {
  'Chờ cọc 30%': 'brand',
  'Đã đặt lịch': 'success',
  'Hoàn thành': 'done',
  'Đã hủy': 'danger',
  'Chưa thanh toán': 'plain',
  'Đã cọc 30%': 'brand',
  'Đã thanh toán đủ': 'success',
  'Chờ thanh toán': 'brand',
  'Thành công': 'success',
  'Thất bại': 'danger',
  'Chưa bắt đầu': 'plain',
  'Đang làm': 'brand',
  'Đã xong': 'success',
  'Chờ gửi': 'brand',
  'Đã gửi': 'success',
}

/** Nhãn trạng thái (booking, thanh toán, việc, e-mail nhắc lịch). */
export function StatusChip({ children }) {
  return (
    <Chip tone={TONE[children] ?? 'plain'} dot className="whitespace-nowrap">
      {children}
    </Chip>
  )
}

export { formatDate, formatMoney }

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

/** "2026-10-24" → "Thứ Bảy 24/10/2026" (tính thứ theo lịch, không theo múi giờ máy). */
export function dayText(ymd) {
  return `${WEEKDAYS[new Date(`${ymd}T00:00:00Z`).getUTCDay()]} ${formatDate(ymd)}`
}

/** Bảng giá của booking: giá, cọc 30%, còn lại 70%, đã trả. */
export function PriceList({ booking }) {
  const rows = [
    ['Giá', formatMoney(booking.price)],
    ['Cọc 30%', formatMoney(booking.deposit)],
    ['Còn lại 70%', formatMoney(booking.remaining)],
    ['Đã trả', formatMoney(booking.paidAmount)],
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="text-right font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Các mốc trong ngày chụp: makeup (nếu có) rồi chụp. */
export function SlotList({ booking }) {
  return (
    <ol className="flex flex-col gap-2">
      {booking.makeup && (
        <li>
          <strong>
            {booking.makeup.start}–{booking.makeup.end}
          </strong>{' '}
          · Makeup với {booking.makeup.staffName} ở khu makeup
        </li>
      )}
      <li>
        <strong>
          {booking.shoot.start}–{booking.shoot.end}
        </strong>{' '}
        · Chụp với {booking.shoot.staffName} ở {booking.shoot.roomName}
      </li>
    </ol>
  )
}

/** Link quay lại đứng riêng (vùng bấm 44px). */
export function BackLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center self-start text-brand underline underline-offset-4">
      ← {children}
    </Link>
  )
}

/** Dòng xác nhận sau một hành động thành công. */
export function Done({ children }) {
  return children ? (
    <p role="status" className="rounded-2xl bg-success-soft p-4 font-semibold text-success">
      {children}
    </p>
  ) : null
}

/** Lỗi chung của một form (không gắn field nào), vd. 409. */
export function FormError({ children }) {
  return children ? (
    <p role="alert" className="font-semibold text-danger">
      {children}
    </p>
  ) : null
}
