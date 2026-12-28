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
/** extraPrices: GET /api/extras, để ghi tiền dịch vụ thêm trả tại studio; chưa tải được thì chỉ ghi tên.
 *  Booking nhiều người: chưa rõ bao nhiêu người dùng dịch vụ thêm nên không cộng tổng. */
export function PriceList({ booking, extraPrices = [] }) {
  const extras = booking.extras.map((x) => extraPrices.find((e) => e.id === x.id)).filter(Boolean)
  const priced = extras.length > 0 && extras.length === booking.extras.length && booking.quantity === 1
  const rows = [
    ['Giá gói', formatMoney(booking.price)],
    ['Cọc 30%', formatMoney(booking.deposit)],
    ['Còn lại 70%', formatMoney(booking.remaining)],
    ['Đã trả', formatMoney(booking.paidAmount)],
    ...(priced
      ? [
          ...extras.map((x) => [`${x.name}, trả tại studio`, formatMoney(x.price)]),
          ['Tổng cả buổi', formatMoney(extras.reduce((sum, x) => sum + x.price, booking.price))],
        ]
      : []),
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
      {booking.extras.length > 0 && !priced && (
        <p className="text-muted">
          Chưa gồm dịch vụ thêm, trả tại studio: {booking.extras.map((x) => x.name).join(', ')}.
        </p>
      )}
    </div>
  )
}

/** Số điện thoại của khách cho người của studio: bấm để gọi. */
export function CustomerPhone({ phone }) {
  return phone ? (
    <a
      href={`tel:${phone}`}
      className="inline-flex min-h-11 items-center self-start font-semibold underline underline-offset-4"
    >
      Gọi khách: {phone}
    </a>
  ) : (
    <p>Khách chưa thêm số điện thoại.</p>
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

/** Link quay lại đứng riêng (vùng bấm 44px). light: nằm trên banner tối. */
export function BackLink({ to, light = false, children }) {
  const tone = light ? 'text-paper focus-visible:outline-gold-light' : 'text-brand'
  return (
    <Link to={to} className={`inline-flex min-h-11 items-center self-start underline underline-offset-4 ${tone}`}>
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
      ? 'Giờ chụp đã bị booking khác giữ. Đổi sang giờ còn trống thì khoản này thành tiền cọc và booking được đặt.'
      : 'Liên hệ khách để hoàn tiền.'
  else
    text = waiting
      ? 'Giờ chụp đã có khách khác giữ. Studio sẽ liên hệ để đổi giờ. Khoản này được tính là tiền cọc, bạn không cần trả lần nữa.'
      : 'Studio sẽ liên hệ để hoàn tiền cho bạn.'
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
