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

/** Booking đang ở bước xem và chọn ảnh, nếu studio đã tải ảnh lên. */
export const picksPhotos = (b) => b.status === 'Đã đặt lịch' && b.paidAmount < b.price

/** Việc khách cần làm với một booking của GET /api/bookings.
 *  photoCount: số ảnh preview, màn nào có nút thì tự thêm vào; 0 nghĩa là chưa chụp hoặc studio chưa tải ảnh lên.
 *  waiting: khách không phải làm gì, chỉ chờ studio. */
export function nextStep(b) {
  const detail = `/lich-chup/${encodeURIComponent(b.id)}`
  if (b.status === 'Chờ cọc 30%')
    return b.heldAmount > 0
      ? { text: 'Đã nhận tiền, studio sẽ liên hệ để đổi giờ.', label: 'Xem booking', to: detail, waiting: true }
      : { text: `Cọc ${formatMoney(b.deposit)} để giữ lịch ${formatDate(b.date)}.`, label: 'Đặt cọc', to: detail }
  if (b.status !== 'Đã đặt lịch') return null
  if (picksPhotos(b)) {
    if (b.photoCount === 0)
      return {
        text: `Ngày chụp: ${formatDate(b.date)}. Ảnh để chọn sẽ có sau buổi chụp.`,
        label: 'Xem booking',
        to: detail,
        waiting: true,
      }
    return {
      text: `Chọn ảnh sau buổi chụp, trả nốt ${formatMoney(b.price - b.paidAmount)}.`,
      label: 'Xem và chọn ảnh',
      to: `${detail}/anh`,
    }
  }
  return b.finalLinkReady
    ? { text: 'File ảnh đã sẵn sàng.', label: 'Nhận ảnh', to: `${detail}/anh` }
    : { text: 'Đã trả đủ, chờ file ảnh.', label: 'Xem ảnh', to: `${detail}/anh`, waiting: true }
}

/** Việc tiếp theo trong hội thoại, trước khi có booking (GET /api/conversations/:id). */
export function conversationStep(c) {
  const to = '/tu-van'
  const pending = c.proposals.find((p) => p.status === 'Chờ khách trả lời')
  if (pending) return { text: `Studio đề xuất lịch ngày ${formatDate(pending.date)}.`, label: 'Trả lời đề xuất', to }
  const agreed = c.proposals.find((p) => p.status === 'Đã đồng ý' && !p.bookingId)
  if (agreed)
    return {
      text: `Bạn đã đồng ý lịch ngày ${formatDate(agreed.date)}, chờ studio tạo booking.`,
      label: 'Xem tư vấn',
      to,
      waiting: true,
    }
  const last = c.messages.findLast((m) => m.type !== 'text')
  if (last?.type !== 'request' || c.status === 'Đã chốt lịch' || c.status === 'Hoàn thành') return null
  return { text: 'Đã gửi yêu cầu, chờ studio xác nhận lịch.', label: 'Xem tư vấn', to, waiting: true }
}
