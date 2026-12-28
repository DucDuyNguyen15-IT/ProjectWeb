import { SELECT } from '../ui.jsx'
import { FieldError } from '../Field.jsx'

// Phần nhỏ dùng chung cho màn hội thoại của admin (G4–G6).

export const CONVERSATION_STATUSES = ['Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành']

// Chip luôn có chữ trạng thái; màu chỉ để nhìn nhanh.
export const STATUS_TONE = {
  'Chưa trả lời': 'dark',
  'Đang tư vấn': 'brand',
  'Đã chốt lịch': 'success',
  'Hoàn thành': 'done',
  'Chờ khách trả lời': 'brand',
  'Đã đồng ý': 'success',
  'Đã từ chối': 'danger',
  'Chờ cọc 30%': 'brand',
}

/** "2026-10-20T17:25:00+07:00" → "17:25 · 20/10/2026" (đọc thẳng chuỗi, không đổi múi giờ). */
export function formatDateTime(iso) {
  return `${iso.slice(11, 16)} · ${formatDate(iso.slice(0, 10))}`
}

/** "2026-10-24" → "24/10/2026" */
export function formatDate(ymd) {
  return `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`
}

export function formatMoney(n) {
  return `${n.toLocaleString('vi-VN')}đ`
}

/** Một dòng mô tả lịch của đề xuất / gợi ý / booking. */
export function slotText({ date, makeup, shoot }) {
  const parts = [formatDate(date)]
  if (makeup) parts.push(`makeup ${makeup.start}–${makeup.end} với ${makeup.staffName}`)
  parts.push(`chụp ${shoot.start}–${shoot.end} với ${shoot.staffName} ở ${shoot.roomName}`)
  return parts.join(', ')
}

/** Ô chọn có value khác chữ hiển thị (SelectField chỉ nhận chuỗi). options: [{value, label}] */
export function OptionField({ id, label, options, error, placeholder = 'Chọn…', className = '', ...select }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select
        id={id}
        name={id}
        className={SELECT}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...select}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <FieldError id={id} error={error} />
    </div>
  )
}
