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
    b.heldAmount > 0
      ? 'Studio đã nhận tiền và sẽ liên hệ để đổi giờ.'
      : `Cọc ${formatMoney(b.deposit)} để studio giữ lịch cho bạn.`,
    `Hẹn gặp bạn ngày ${formatDate(b.date)}. Chụp xong, studio tải ảnh lên để bạn chọn.`,
    'Chọn những ảnh bạn muốn studio chỉnh.',
    `Trả nốt ${formatMoney(b.price - b.paidAmount)} để nhận file ảnh.`,
    b.finalLinkReady ? 'File đã sẵn sàng. Bấm Nhận ảnh để lấy link.' : 'Studio đang chỉnh ảnh và sẽ gửi link file.',
  ]
  return { steps, current, hint: hints[current] ?? 'Cảm ơn bạn đã chụp cùng GradStudio.' }
}

/** Việc khách cần làm với một booking, chỉ từ GET /api/bookings (không gọi gallery cho từng booking). */
export function nextStep(b) {
  const detail = `/lich-chup/${encodeURIComponent(b.id)}`
  if (b.status === 'Chờ cọc 30%')
    return b.heldAmount > 0
      ? { text: 'Studio đã nhận tiền và sẽ liên hệ để đổi giờ.', label: 'Xem booking', to: detail }
      : { text: `Cọc ${formatMoney(b.deposit)} để giữ lịch ${formatDate(b.date)}.`, label: 'Đặt cọc', to: detail }
  if (b.status !== 'Đã đặt lịch') return null
  if (b.paidAmount < b.price)
    return { text: 'Sau buổi chụp, chọn ảnh rồi trả phần còn lại.', label: 'Xem và chọn ảnh', to: `${detail}/anh` }
  return b.finalLinkReady
    ? { text: 'File ảnh đã sẵn sàng.', label: 'Nhận ảnh', to: `${detail}/anh` }
    : { text: 'Bạn đã trả đủ. Studio đang chuẩn bị file ảnh.', label: 'Xem ảnh', to: `${detail}/anh` }
}
