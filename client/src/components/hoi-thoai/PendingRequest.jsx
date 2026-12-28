import { useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'
import { FormError, dayText } from '../booking/shared.jsx'
import { TextField } from '../Field.jsx'
import { ActionButton, CARD, Chip } from '../ui.jsx'
import { useFormErrors } from '../useFormErrors.js'
import { formatMoney } from './admin.jsx'

function Slot({ slot }) {
  const { makeup, shoot } = slot
  return (
    <ul className="flex flex-col gap-1">
      {makeup && (
        <li>
          <strong className="whitespace-nowrap">
            {makeup.start}–{makeup.end}
          </strong>{' '}
          Makeup với {makeup.staffName}
        </li>
      )}
      <li>
        <strong className="whitespace-nowrap">
          {shoot.start}–{shoot.end}
        </strong>{' '}
        Chụp với {shoot.staffName} ở {shoot.roomName}
      </li>
    </ul>
  )
}

/**
 * Yêu cầu khách đang chờ (GET …/pending-request): server đã xếp sẵn thợ và phòng cho giờ khách chọn.
 * Còn trống thì một nút là xong (POST …/requests/:messageId/confirm); muốn giờ khác thì mở form đề xuất, điền sẵn.
 */
export default function PendingRequest({ conversationId, pending, onConfirmed, onFailed, onOther }) {
  const send = useRequest()
  const perPerson = pending.priceUnit === 'người'
  const [values, setValues] = useState({ quantity: '' })
  const { errors, formError, submitting, submit } = useFormErrors(values, (v) =>
    perPerson && !(/^\d+$/.test(v.quantity) && Number(v.quantity) >= 1 && Number(v.quantity) <= 200)
      ? { quantity: 'Nhập số người từ 1 đến 200.' }
      : {},
  )
  const { available, slot } = pending

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      try {
        answer = await send(
          `/api/conversations/${encodeURIComponent(conversationId)}/requests/${encodeURIComponent(pending.messageId)}/confirm`,
          { method: 'POST', body: perPerson ? { quantity: Number(values.quantity) } : {} },
        )
      } catch (err) {
        if (err.status === 409) onFailed() // giờ vừa bị đặt mất, hoặc quản lý khác đã xử lý
        throw err
      }
    })
    if (ok) onConfirmed(answer)
  }

  return (
    <section aria-labelledby="yeu-cau-cho" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="yeu-cau-cho" className="text-2xl">
          Khách yêu cầu lịch
        </h2>
        <Chip tone={available ? 'success' : 'danger'} dot>
          {available ? 'Còn trống' : 'Chưa xác nhận được'}
        </Chip>
      </div>
      {pending.package && (
        <p className="break-words">
          {pending.package.name} · {formatMoney(pending.package.price)}/{pending.priceUnit}
        </p>
      )}
      {!available && <p className="font-semibold text-danger">{pending.reason}</p>}
      {slot && (
        <div className={`flex flex-col gap-2 rounded-2xl p-4 ${available ? 'bg-success-soft' : 'bg-sand-soft'}`}>
          <p className="font-semibold">
            {!available && 'Giờ trống gần nhất: '}
            {dayText(slot.date)}
          </p>
          <Slot slot={slot} />
        </div>
      )}
      {available ? (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {perPerson && (
            <TextField
              id="so-nguoi"
              label="Số người"
              inputMode="numeric"
              autoComplete="off"
              value={values.quantity}
              onChange={(e) => setValues({ quantity: e.target.value })}
              error={errors.quantity}
            />
          )}
          <FormError>{formError}</FormError>
          <p className="text-muted">Xác nhận xong, khách nhận booking để cọc 30%. Cọc rồi lịch mới được giữ.</p>
          <div className="flex flex-wrap gap-3">
            <ActionButton type="submit" variant="primary" busy={submitting}>
              {submitting ? 'Đang xác nhận…' : 'Xác nhận lịch'}
            </ActionButton>
            <ActionButton onClick={onOther} disabled={submitting}>
              Đề xuất giờ khác
            </ActionButton>
          </div>
        </form>
      ) : (
        <ActionButton variant="primary" onClick={onOther} className="self-start">
          {slot ? 'Đề xuất giờ này' : 'Đề xuất giờ khác'}
        </ActionButton>
      )}
    </section>
  )
}
