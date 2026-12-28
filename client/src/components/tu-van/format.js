// Hiện thời điểm/ngày của API (ISO 8601 +07:00, YYYY-MM-DD) đúng như server gửi, không đổi múi giờ.
export const timeOf = (iso) => `${iso.slice(11, 16)} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`
export const dateVN = (ymd) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`
export const money = (n) => `${n.toLocaleString('vi-VN')}đ`

// Trạng thái hội thoại và đề xuất (03-conversations.md): chữ luôn hiện, màu chỉ để nhấn.
export const STATUS_TONE = {
  'Chưa trả lời': 'dark',
  'Đang tư vấn': 'brand',
  'Đã chốt lịch': 'success',
  'Hoàn thành': 'done',
  'Chờ khách trả lời': 'brand',
  'Đã đồng ý': 'success',
  'Đã từ chối': 'danger',
}

/** Thêm tin vừa gửi vào hội thoại; bản cập nhật trực tiếp có thể đã mang tin đó tới trước. */
export const withMessage = (c, message) =>
  c.messages.some((m) => m.id === message.id) ? c.messages : [...c.messages, message]
