import { useEffect, useRef } from 'react'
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

/** Bảng giá của booking: giá, cọc 30%, còn lại 70%, đã trả. R3: giá không gồm dịch vụ thêm, nên nói rõ. */
export function PriceList({ booking }) {
  const rows = [
    ['Giá', formatMoney(booking.price)],
    ['Cọc 30%', formatMoney(booking.deposit)],
    ['Còn lại 70%', formatMoney(booking.remaining)],
    ['Đã trả', formatMoney(booking.paidAmount)],
  ]
  return (
    <div className="flex flex-col gap-2">
      <dl className="grid grid-cols-2 content-start gap-x-4 gap-y-2">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      {booking.extras.length > 0 && (
        <p className="text-muted">
          Giá này chỉ gồm gói chụp, chưa gồm dịch vụ thêm: {booking.extras.map((x) => x.name).join(', ')}.
        </p>
      )}
    </div>
  )
}

/** Các mốc trong ngày chụp: makeup (nếu có) rồi chụp. */
export function SlotList({ booking }) {
  return (
    <ol className="flex flex-col gap-2">
      {booking.makeup && (
        <li>
          <strong className="whitespace-nowrap">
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

/** Dòng xác nhận sau một hành động thành công; tự cuộn vào khung nhìn nếu đang nằm ngoài. */
export function Done({ children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (children) ref.current.scrollIntoView({ block: 'nearest' })
  }, [children])
  return children ? (
    <p ref={ref} role="status" className="appear scroll-m-4 rounded-2xl bg-success-soft p-4 font-semibold text-success">
      {children}
    </p>
  ) : null
}

/** Tiền VNPay đã nhận nhưng chưa dùng được cho booking (06: heldAmount). admin: lời cho người của studio. */
export function HeldNotice({ booking, admin = false }) {
  if (!booking.heldAmount) return null
  const amount = formatMoney(booking.heldAmount)
  const waiting = booking.status === 'Chờ cọc 30%'
  let text
  if (admin)
    text = waiting
      ? 'Khách đã trả nhưng giờ chụp vừa bị booking khác giữ. Đổi sang giờ còn trống thì khoản này được tính là cọc và booking được đặt luôn.'
      : 'Khoản này không dùng cho booking. Liên hệ khách để hoàn tiền.'
  else
    text = waiting
      ? 'Giờ chụp vừa bị khách khác giữ trước. Studio sẽ liên hệ để đổi giờ và tính khoản này là tiền cọc, bạn không cần trả lần nữa.'
      : 'Khoản này không dùng cho booking. Studio sẽ liên hệ để hoàn lại cho bạn.'
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-danger-soft p-4">
      <p className="font-semibold text-danger">Studio đang giữ {amount}</p>
      <p>{text}</p>
    </div>
  )
}

/** Lỗi chung của một form (không gắn field nào), vd. 409. */
export function FormError({ children }) {
  return children ? (
    <p role="alert" className="font-semibold text-danger">
      {children}
    </p>
  ) : null
}
