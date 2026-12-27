import { useState } from 'react'
import { useApi } from '../../api/useApi.js'
import { useRequest } from '../../auth/AuthContext.jsx'
import { CheckField, TextField } from '../Field.jsx'
import { useFormErrors } from '../useFormErrors.js'
import { ActionButton, ButtonLink, CARD, Chip, INVALID } from '../ui.jsx'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { OptionField, STATUS_TONE, formatMoney, slotText } from './admin.jsx'

// Giới hạn của POST /api/bookings (05).
function validate(v) {
  const e = {}
  if (!v.packageId) e.packageId = 'Chọn gói.'
  const type = v.shootType.trim()
  if (!type) e.shootType = 'Nhập loại buổi chụp.'
  else if (type.length > 100) e.shootType = 'Loại buổi chụp tối đa 100 ký tự.'
  const q = Number(v.quantity)
  if (!Number.isInteger(q) || q < 1 || q > 200) e.quantity = 'Số lượng phải là số nguyên từ 1 đến 200.'
  if (v.note.length > 500) e.note = 'Ghi chú tối đa 500 ký tự.'
  return e
}

/** Form đủ trường, chỉ hiện khi khách đã đồng ý một đề xuất. */
function BookingFields({ conversationId, proposal, request, onCreated }) {
  const send = useRequest()
  const services = useApi('/api/services')
  const extras = useApi('/api/extras')
  const d = request?.requestDetails
  const [values, setValues] = useState({
    packageId: d?.packageId ?? '',
    shootType: '',
    extraIds: d?.extraIds ?? [],
    quantity: '1',
    note: '',
  })
  const { errors, formError, submitting, submit } = useFormErrors(values, validate)
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }))
  const toggleExtra = (id, on) =>
    set('extraIds', on ? [...values.extraIds, id] : values.extraIds.filter((x) => x !== id))

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send('/api/bookings', {
        method: 'POST',
        body: {
          conversationId,
          proposalId: proposal.id,
          packageId: values.packageId,
          shootType: values.shootType.trim(),
          extraIds: values.extraIds,
          quantity: Number(values.quantity),
          note: values.note.trim() || null,
        },
      })
    })
    if (ok) onCreated(answer.booking)
  }

  if (services.loading || extras.loading) return <LoadingState label="Đang tải gói và dịch vụ thêm…" />
  if (services.error) return <ErrorState error={services.error} onRetry={services.reload} />
  if (extras.error) return <ErrorState error={extras.error} onRetry={extras.reload} />
  const packages = services.data.services.flatMap((s) =>
    s.packages.map((p) => ({ value: p.id, label: `${p.name} · ${formatMoney(p.price)}/${s.priceUnit}` })),
  )
  if (packages.length === 0) return <EmptyState>Chưa có gói chụp nào để tạo booking.</EmptyState>

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 font-semibold text-danger">
          {formError}
        </p>
      )}
      <OptionField
        id="packageId"
        label="Gói chụp"
        options={packages}
        value={values.packageId}
        onChange={(e) => set('packageId', e.target.value)}
        error={errors.packageId}
      />
      <TextField
        id="shootType"
        label="Loại buổi chụp"
        placeholder="vd. Tốt nghiệp cá nhân"
        maxLength={100}
        value={values.shootType}
        onChange={(e) => set('shootType', e.target.value)}
        error={errors.shootType}
      />
      <TextField
        id="quantity"
        label="Số lượng (người hoặc gói)"
        type="number"
        min={1}
        max={200}
        value={values.quantity}
        onChange={(e) => set('quantity', e.target.value)}
        error={errors.quantity}
      />
      {extras.data.extras.length > 0 && (
        <fieldset className="flex flex-col gap-1 rounded-2xl border border-line bg-sand-soft p-4">
          <legend className="float-left font-semibold">Dịch vụ thêm</legend>
          {extras.data.extras.map((x) => (
            <CheckField
              key={x.id}
              id={`extra-${x.id}`}
              label={x.name}
              checked={values.extraIds.includes(x.id)}
              onChange={(e) => toggleExtra(x.id, e.target.checked)}
            />
          ))}
        </fieldset>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor="note" className="font-semibold">
          Ghi chú (không bắt buộc)
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={500}
          className={`w-full rounded-2xl border border-line-strong bg-paper px-4 py-2 text-ink ${INVALID}`}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={errors.note ? 'note-error' : undefined}
          value={values.note}
          onChange={(e) => set('note', e.target.value)}
        />
        {errors.note && (
          <p id="note-error" className="font-semibold text-danger">
            {errors.note}
          </p>
        )}
      </div>
      <ActionButton type="submit" variant="primary" busy={submitting}>
        {submitting ? 'Đang tạo…' : 'Tạo booking'}
      </ActionButton>
    </form>
  )
}

/** Yêu cầu của khách mà đề xuất này trả lời: yêu cầu gần nhất đứng trước tin đề xuất. */
const requestOf = (proposal, messages) =>
  messages
    .slice(
      0,
      messages.findIndex((m) => m.proposalId === proposal.id),
    )
    .findLast((m) => m.type === 'request')

/**
 * G6: tạo booking từ đề xuất khách đã đồng ý. Trước đó nút bị khóa, lý do hiện ngay cạnh nút.
 */
export default function CreateBookingForm({ conversationId, proposals, messages, onBooked }) {
  const [created, setBooking] = useState(null)
  const agreed = proposals.findLast((p) => p.status === 'Đã đồng ý' && !p.bookingId)
  const booking = agreed ? null : created // khách đồng ý buổi tiếp theo thì hiện form mới
  const booked = proposals.filter((p) => p.bookingId)
  const waiting = proposals.some((p) => p.status === 'Chờ khách trả lời')

  return (
    <section aria-labelledby="tao-booking" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="tao-booking" className="border-b border-line pb-3 text-2xl">
        Tạo booking
      </h2>
      {!booking &&
        booked.map((p) => (
          <p key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-sand-soft px-4 py-3">
            Đã có booking cho lịch {slotText(p)}.
            <ButtonLink to={`/admin/booking/${encodeURIComponent(p.bookingId)}`} variant="outline">
              Quản lý booking {p.bookingId}
            </ButtonLink>
          </p>
        ))}
      {booking ? (
        <div role="status" className="flex flex-col gap-2 rounded-2xl border border-success/30 bg-success-soft p-4">
          <p className="flex flex-wrap items-center gap-2">
            <strong>Đã tạo booking {booking.id}</strong>
            <Chip tone={STATUS_TONE[booking.status]} dot>
              {booking.status}
            </Chip>
          </p>
          <p>
            {booking.package.name} · {slotText(booking)}
          </p>
          <p>
            Tổng <span className="whitespace-nowrap font-semibold">{formatMoney(booking.price)}</span> · cọc 30%{' '}
            <span className="whitespace-nowrap font-semibold">{formatMoney(booking.deposit)}</span> · còn lại{' '}
            <span className="whitespace-nowrap font-semibold">{formatMoney(booking.remaining)}</span>. Khách thanh toán
            cọc ở mục Lịch chụp của mình.
          </p>
          <ButtonLink to={`/admin/booking/${encodeURIComponent(booking.id)}`} variant="outline" className="self-start">
            Quản lý booking {booking.id}
          </ButtonLink>
        </div>
      ) : agreed ? (
        <>
          <p className="rounded-xl bg-brand-soft px-4 py-3 font-semibold text-ink">
            Khách đã đồng ý: {slotText(agreed)}.
          </p>
          <BookingFields
            key={agreed.id}
            conversationId={conversationId}
            proposal={agreed}
            request={requestOf(agreed, messages)}
            onCreated={(b) => {
              setBooking(b)
              onBooked(b)
            }}
          />
        </>
      ) : booked.length > 0 && !waiting ? null : (
        <div className="flex flex-col gap-2">
          <p id="ly-do-khoa">
            {waiting
              ? 'Chưa tạo được booking: khách chưa trả lời đề xuất. Nút sẽ mở khi khách đồng ý.'
              : 'Chưa tạo được booking: cần gửi đề xuất lịch và chờ khách đồng ý.'}
          </p>
          <button
            type="button"
            disabled
            aria-describedby="ly-do-khoa"
            className="inline-flex min-h-11 cursor-not-allowed items-center justify-center rounded-full border border-dashed border-line-strong px-6 font-semibold text-muted"
          >
            Tạo booking
          </button>
        </div>
      )}
    </section>
  )
}
