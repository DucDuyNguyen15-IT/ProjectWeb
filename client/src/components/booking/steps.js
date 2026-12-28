import { formatDate, formatMoney } from '../hoi-thoai/admin.jsx'

/**
 * 5 bước của một booking. API không cho khách biết buổi chụp đã xong chưa, nên "có ảnh preview" được
 * tính là đã chụp. Mỗi bước tính riêng: dữ liệu mẫu có booking trả đủ mà chưa chọn ảnh.
 */
export function bookingSteps(b, gallery) {
  const received = b.status === 'Hoàn thành'
  const steps = [
    { label: 'Cọc 30%', done: b.paidAmount >= b.deposit },
    { label: 'Chụp ảnh', done: gallery.photos.length > 0 },
    { label: 'Chọn ảnh', done: gallery.selectedCount > 0 },
    { label: 'Trả 70%', done: b.paidAmount >= b.price },
    { label: 'Nhận ảnh', done: received },
  ].map((s) => ({ ...s, done: received || s.done }))
  const current = steps.findIndex((s) => !s.done)
  const hints = [
    b.heldAmount > 0 ? 'Đã nhận tiền, studio sẽ liên hệ để đổi giờ.' : `Cọc ${formatMoney(b.deposit)} để giữ lịch.`,
    `Ngày chụp: ${formatDate(b.date)}.`,
    null,
    `Còn lại ${formatMoney(b.price - b.paidAmount)}.`,
    b.finalLinkReady ? 'File ảnh đã sẵn sàng.' : 'Studio đang chỉnh ảnh.',
  ]
  return { steps, current, hint: hints[current] }
}

/** Việc khách cần làm với một booking, chỉ từ GET /api/bookings (không gọi gallery cho từng booking). */
export function nextStep(b) {
  const detail = `/lich-chup/${encodeURIComponent(b.id)}`
  if (b.status === 'Chờ cọc 30%')
    return b.heldAmount > 0
      ? { text: 'Đã nhận tiền, studio sẽ liên hệ để đổi giờ.', label: 'Xem booking', to: detail }
      : { text: `Cọc ${formatMoney(b.deposit)} để giữ lịch ${formatDate(b.date)}.`, label: 'Đặt cọc', to: detail }
  if (b.status !== 'Đã đặt lịch') return null
  if (b.paidAmount < b.price)
    return {
      text: `Chọn ảnh sau buổi chụp, trả nốt ${formatMoney(b.price - b.paidAmount)}.`,
      label: 'Xem và chọn ảnh',
      to: `${detail}/anh`,
    }
  return b.finalLinkReady
    ? { text: 'File ảnh đã sẵn sàng.', label: 'Nhận ảnh', to: `${detail}/anh` }
    : { text: 'Đã trả đủ, chờ file ảnh.', label: 'Xem ảnh', to: `${detail}/anh` }
}
