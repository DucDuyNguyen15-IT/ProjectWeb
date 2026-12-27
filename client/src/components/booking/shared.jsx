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
    <Chip tone={TONE[children] ?? 'plain'} dot>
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

/** Ô ngày kiểu tờ lịch (trang trí, ngày đầy đủ vẫn hiện bằng chữ trong thẻ). */
export function DateBlock({ ymd }) {
  return (
    <span
      aria-hidden="true"
      className="flex flex-none flex-col items-center justify-center rounded-xl border border-line bg-sand-soft px-3 py-2 text-center"
    >
      <span className="font-serif text-3xl leading-none font-semibold text-ink">{ymd.slice(8, 10)}</span>
      <span className="mt-1 text-sm font-semibold whitespace-nowrap text-brand">
        {ymd.slice(5, 7)}/{ymd.slice(0, 4)}
      </span>
    </span>
  )
}

/** Thanh tiến độ thanh toán dùng <progress> gốc (trang trí, số tiền luôn hiện bằng chữ). */
export function PriceProgress({ paid, total }) {
  return (
    <progress
      value={paid}
      max={total || 1}
      aria-hidden="true"
      className={paid >= total ? 'price-bar price-bar-done' : 'price-bar'}
    />
  )
}

/** Bảng giá của booking kiểu biên lai: giá, cọc 30%, còn lại 70%, đã trả. R3: giá không gồm dịch vụ thêm, nên nói rõ. */
export function PriceList({ booking }) {
  const rows = [
    ['Giá', formatMoney(booking.price)],
    ['Cọc 30%', formatMoney(booking.deposit)],
    ['Còn lại 70%', formatMoney(booking.remaining)],
  ]
  const paidFull = booking.paidAmount >= booking.price
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-sand-soft p-4">
      <dl className="flex flex-col gap-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className={`whitespace-nowrap font-semibold text-ink ${k === 'Giá' ? 'text-lg' : ''}`}>{v}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t border-dashed border-line-strong pt-2">
          <dt className="text-sm font-semibold text-ink">Đã trả</dt>
          <dd className={`whitespace-nowrap text-lg font-semibold ${paidFull ? 'text-success' : 'text-brand'}`}>
            {formatMoney(booking.paidAmount)}
          </dd>
        </div>
      </dl>
      {booking.extras.length > 0 && (
        <p className="border-t border-line pt-2 text-sm text-muted">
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
        <li className="flex items-start gap-3 rounded-xl border border-line bg-sand-soft px-4 py-3">
          <span aria-hidden="true" className="mt-2 size-2 flex-none rounded-full bg-gold" />
          <span>
            <strong className="whitespace-nowrap">
              {booking.makeup.start}–{booking.makeup.end}
            </strong>{' '}
            · Makeup với {booking.makeup.staffName} ở khu makeup
          </span>
        </li>
      )}
      <li className="flex items-start gap-3 rounded-xl border border-line bg-sand-soft px-4 py-3">
        <span aria-hidden="true" className="mt-2 size-2 flex-none rounded-full bg-gold" />
        <span>
          <strong className="whitespace-nowrap">
            {booking.shoot.start}–{booking.shoot.end}
          </strong>{' '}
          · Chụp với {booking.shoot.staffName} ở {booking.shoot.roomName}
        </span>
      </li>
    </ol>
  )
}

/** Link quay lại đứng riêng trong band tối (vùng bấm 44px). */
export function BackLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center self-start font-semibold text-sand underline underline-offset-4 hover:text-paper"
    >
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
    <p
      ref={ref}
      role="status"
      className="appear scroll-m-4 rounded-2xl border border-success/30 bg-success-soft p-4 font-semibold text-success shadow-card"
    >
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
    <div className="flex flex-col gap-1 rounded-2xl border border-danger/30 bg-danger-soft p-4">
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
