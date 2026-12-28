import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import fallback from '../assets/img/ky-yeu.jpg'
import PhotoPage from '../components/PhotoPage.jsx'
import { DateTile, PaidBar, waitingFor } from '../components/admin/BookingBits.jsx'
import { BookingSteps } from '../components/booking/BookingSteps.jsx'
import { PACKAGE_PHOTOS } from '../components/packagePhotos.js'
import DaySchedule from '../components/hoi-thoai/DaySchedule.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
import { ActionButton, CARD } from '../components/ui.jsx'
import { Done, FormError, PriceList, SlotList, StatusChip, dayText } from '../components/booking/shared.jsx'
import { CheckResult, SlotFields, slotBody, slotValues, validateSlot } from '../components/hoi-thoai/ProposalForm.jsx'

/** Đổi ngày giờ: kiểm tra trùng với excludeBookingId (04) rồi PATCH /api/bookings/:id (05). */
function RescheduleForm({ booking, onSaved }) {
  const send = useRequest()
  const resources = useApi('/api/resources')
  const [values, setValues] = useState(() => slotValues(booking))
  const [check, setCheck] = useState(null)
  const { errors, formError, submitting, submit } = useFormErrors(values, validateSlot)

  function set(key, value) {
    setValues((v) => ({ ...v, [key]: value }))
    setCheck(null)
  }

  function runCheck() {
    submit(async () => {
      setCheck(
        await send('/api/schedule/check', {
          method: 'POST',
          body: { ...slotBody(values), excludeBookingId: booking.id },
        }),
      )
    })
  }

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send(`/api/bookings/${encodeURIComponent(booking.id)}`, {
        method: 'PATCH',
        body: slotBody(values),
      })
    })
    if (ok) {
      setCheck(null)
      onSaved(answer.booking, `Đã đổi lịch ${booking.id} sang ${dayText(answer.booking.date)}.`)
    }
  }

  return (
    <section aria-labelledby="doi-gio" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="doi-gio" className="text-2xl">
        Đổi ngày giờ
      </h2>
      {resources.loading ? (
        <LoadingState label="Đang tải nhân viên và phòng…" />
      ) : resources.error ? (
        <ErrorState error={resources.error} onRetry={resources.reload} />
      ) : resources.data.staff.length === 0 && resources.data.rooms.length === 0 ? (
        <EmptyState>Chưa có nhân viên hay phòng nào để xếp lịch.</EmptyState>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <TextField
            id="date"
            label="Ngày chụp"
            type="date"
            value={values.date}
            onChange={(e) => set('date', e.target.value)}
            error={errors.date}
          />
          <SlotFields
            values={values}
            set={set}
            errors={errors}
            staff={resources.data.staff}
            rooms={resources.data.rooms}
          />
          <CheckResult
            check={check}
            onUse={(s) => {
              setValues((v) => ({ ...v, ...slotValues(s) }))
              setCheck(null)
            }}
          />
          <FormError>{formError}</FormError>
          <div className="flex flex-wrap gap-3">
            <ActionButton onClick={runCheck} disabled={submitting}>
              Kiểm tra lịch
            </ActionButton>
            <ActionButton type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Đang lưu…' : 'Lưu giờ mới'}
            </ActionButton>
          </div>
        </form>
      )}
      <DaySchedule values={values} />
    </section>
  )
}

const validateLink = ({ url }) => {
  const v = url.trim()
  if (!v) return { url: 'Nhập link file ảnh.' }
  if (!v.startsWith('https://')) return { url: 'Link phải bắt đầu bằng https://.' }
  if (v.length < 12 || v.length > 500) return { url: 'Link từ 12 đến 500 ký tự.' }
  return {}
}

/** Link file ảnh đã chỉnh (PUT /api/bookings/:id/final-link), chỉ khi Đã đặt lịch. */
function FinalLinkForm({ booking, onSaved }) {
  const send = useRequest()
  const [values, setValues] = useState({ url: booking.finalLink ?? '' })
  const { errors, formError, submitting, submit } = useFormErrors(values, validateLink)

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send(`/api/bookings/${encodeURIComponent(booking.id)}/final-link`, {
        method: 'PUT',
        body: { url: values.url.trim() },
      })
    })
    if (ok) onSaved(answer.booking, 'Đã lưu link file ảnh. Khách nhận ảnh được sau khi trả đủ.')
  }

  return (
    <form noValidate onSubmit={onSubmit} className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 className="text-2xl">Link file ảnh</h2>
      <TextField
        id="url"
        label="Link tải file ảnh"
        type="url"
        hint="Bắt đầu bằng https://"
        value={values.url}
        onChange={(e) => setValues({ url: e.target.value })}
        error={errors.url}
      />
      <FormError>{formError}</FormError>
      <ActionButton type="submit" disabled={submitting} className="self-start">
        {submitting ? 'Đang lưu…' : 'Lưu link'}
      </ActionButton>
    </form>
  )
}

const validateReason = ({ reason }) => {
  const v = reason.trim()
  if (!v) return { reason: 'Nhập lý do hủy.' }
  if (v.length > 500) return { reason: 'Lý do hủy tối đa 500 ký tự.' }
  return {}
}

/** Hủy booking (POST …/cancel): bắt buộc nhập lý do, thay cho hộp xác nhận. */
function CancelForm({ booking, onSaved }) {
  const send = useRequest()
  const [values, setValues] = useState({ reason: '' })
  const { errors, formError, submitting, submit } = useFormErrors(values, validateReason)

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send(`/api/bookings/${encodeURIComponent(booking.id)}/cancel`, {
        method: 'POST',
        body: { reason: values.reason.trim() },
      })
    })
    if (ok) onSaved(answer.booking, `Đã hủy booking ${booking.id}.`)
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-2xl border-2 border-danger bg-paper p-4 md:p-6"
    >
      <h2 className="text-2xl">Hủy booking</h2>
      <p>Không hoàn tác được. Nhắc lịch chưa gửi sẽ bị hủy, việc của nhân viên bị khóa.</p>
      <TextField
        id="reason"
        label="Lý do hủy"
        value={values.reason}
        onChange={(e) => setValues({ reason: e.target.value })}
        error={errors.reason}
      />
      <FormError>{formError}</FormError>
      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-11 items-center justify-center self-start rounded-full border border-danger px-6 font-semibold text-danger hover:bg-danger-soft"
      >
        {submitting ? 'Đang hủy…' : 'Hủy booking'}
      </button>
    </form>
  )
}

// G10: admin xem một booking, đổi giờ, thêm link file, hủy (GET /api/bookings/:id + các hành động của 05).
export default function AdminBookingChiTiet() {
  const { id } = useParams()
  const { data, error, loading, reload, setData } = useApi(`/api/bookings/${encodeURIComponent(id)}`)
  const [done, setDone] = useState(null)
  const b = data?.booking
  const open = b && (b.status === 'Chờ cọc 30%' || b.status === 'Đã đặt lịch')

  function onSaved(next, message) {
    setData({ booking: next })
    setDone(message)
  }

  return (
    <PhotoPage
      title={`Booking ${id}`}
      photo={PACKAGE_PHOTOS[b?.package.id] ?? fallback}
      back={
        <Link to="/admin/booking" className="inline-flex min-h-11 items-center self-start font-semibold underline">
          ← Danh sách booking
        </Link>
      }
      banner={
        b && (
          <>
            <p className="text-lg break-words">
              <strong>{b.customer.name}</strong> · {b.package.name} · {b.shootType}
            </p>
            <p className="flex flex-wrap gap-2">
              <StatusChip>{b.status}</StatusChip> <StatusChip>{b.paymentStatus}</StatusChip>
            </p>
          </>
        )
      }
    >
      {loading ? (
        <LoadingState label="Đang tải booking…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <BookingSteps booking={b} />
          <section aria-labelledby="tom-tat" className={`${CARD} grid gap-6 p-4 md:grid-cols-2 md:p-6`}>
            <div className="flex flex-col gap-4 md:flex-row">
              <DateTile date={b.date} />
              <div className="flex min-w-0 flex-col gap-3">
                <h2 id="tom-tat" className="text-2xl">
                  {waitingFor(b)}
                </h2>
                <SlotList booking={b} />
                {b.finalLink && <p className="break-all">Link file: {b.finalLink}</p>}
                {b.cancelReason && <p>Lý do hủy: {b.cancelReason}</p>}
              </div>
            </div>
            <div className="flex flex-col gap-4">
              <PaidBar booking={b} />
              <PriceList booking={b} />
            </div>
          </section>
          <Done>{done}</Done>
          {open ? (
            <div className="grid gap-6 xl:grid-cols-2">
              <RescheduleForm key={`${b.date}-${b.shoot.start}`} booking={b} onSaved={onSaved} />
              <div className="flex flex-col gap-6">
                {b.status === 'Đã đặt lịch' ? (
                  <FinalLinkForm booking={b} onSaved={onSaved} />
                ) : (
                  <p className={`${CARD} p-4 md:p-6`}>
                    Link file ảnh thêm được sau khi khách cọc 30% (booking Đã đặt lịch).
                  </p>
                )}
                <CancelForm booking={b} onSaved={onSaved} />
              </div>
            </div>
          ) : (
            <p>Booking đã {b.status === 'Đã hủy' ? 'hủy' : 'hoàn thành'}, không đổi được nữa.</p>
          )}
        </>
      )}
    </PhotoPage>
  )
}
