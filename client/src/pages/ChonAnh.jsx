import { useState } from 'react'
import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { FieldError } from '../components/Field.jsx'
import { ActionButton, CARD } from '../components/ui.jsx'
import { BackLink, Done, FormError, StatusChip, formatMoney } from '../components/booking/shared.jsx'
import { usePayment } from '../components/booking/usePayment.js'
import PhotoViewer from '../components/booking/PhotoViewer.jsx'
import { AuthImage } from '../components/AuthImage.jsx'

/** Lưới ảnh chọn được: mỗi ảnh là <label> bọc ảnh + checkbox thật + chữ "Đã chọn" (không chỉ bằng viền). */
function PhotoPicker({ gallery, picked, toggle, onView }) {
  const locked = gallery.selectionLocked
  return (
    <fieldset className="min-w-0">
      <legend className="pb-3 font-semibold">Ảnh preview ({gallery.photos.length} ảnh)</legend>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {gallery.photos.map((p, i) => {
          const on = picked.has(p.id)
          return (
            <li
              key={p.id}
              className={`flex flex-col rounded-2xl border-2 p-2 ${on ? 'border-brand bg-brand-soft' : 'border-line bg-paper'}`}
            >
              <label className={`flex flex-col gap-2 ${locked ? '' : 'cursor-pointer'}`}>
                <AuthImage
                  src={p.url}
                  alt={`Ảnh preview ${p.name}`}
                  loading="lazy"
                  className="aspect-4/3 h-auto w-full max-w-full rounded-lg bg-sand object-cover"
                />
                <span className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5 accent-brand"
                    checked={on}
                    disabled={locked}
                    onChange={() => toggle(p.id)}
                  />
                  <span className="min-w-0 break-words text-sm">
                    {on ? <strong>Đã chọn</strong> : 'Chọn'} {p.name}
                  </span>
                </span>
              </label>
              <button
                type="button"
                onClick={() => onView(i)}
                className="min-h-11 self-start text-sm font-semibold text-brand underline underline-offset-4"
              >
                Xem lớn<span className="sr-only"> {p.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}

/** Bước cuối: trả phần còn lại, link file, Nhận ảnh (POST …/receive). */
function Finish({ booking, selectedCount, onReceived }) {
  const request = useRequest()
  const { pay, paying, error: payError } = usePayment(booking.id)
  const [receiving, setReceiving] = useState(false)
  const [error, setError] = useState(null)
  const owed = booking.price - booking.paidAmount
  const reasons = []
  if (!booking.finalLink) reasons.push('Studio chưa gửi link file ảnh.')
  if (owed > 0) reasons.push(`Còn ${formatMoney(owed)} chưa thanh toán.`)

  async function receive() {
    setReceiving(true)
    setError(null)
    try {
      const data = await request(`/api/bookings/${encodeURIComponent(booking.id)}/receive`, { method: 'POST' })
      onReceived(data.booking)
    } catch (e) {
      setError(e.message)
    } finally {
      setReceiving(false)
    }
  }

  return (
    <section aria-labelledby="hoan-tat" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="hoan-tat" className="text-2xl">
        Hoàn tất
      </h2>
      <p className="flex flex-wrap items-center gap-2">
        Booking <StatusChip>{booking.status}</StatusChip> <StatusChip>{booking.paymentStatus}</StatusChip>
      </p>
      {booking.status === 'Hoàn thành' ? (
        <p>
          Bạn đã nhận ảnh.{' '}
          <a
            href={booking.finalLink}
            className="inline-flex min-h-11 items-center break-all text-brand underline underline-offset-4"
          >
            Tải file ảnh
          </a>
        </p>
      ) : booking.status !== 'Đã đặt lịch' ? (
        <p>Booking đang ở trạng thái {booking.status}, chưa nhận ảnh được.</p>
      ) : (
        <>
          {owed > 0 && (
            <ActionButton variant="primary" onClick={() => pay('remaining')} disabled={paying}>
              {paying ? 'Đang chuyển tới trang thanh toán…' : `Thanh toán phần còn lại · ${formatMoney(owed)}`}
            </ActionButton>
          )}
          {owed > 0 && selectedCount === 0 && <p className="text-muted">Chọn ảnh trước khi thanh toán phần còn lại.</p>}
          {/* 409 của server (buổi chụp chưa xong, chưa chọn ảnh — R6) hiện nguyên văn cạnh nút. */}
          <FormError>{payError}</FormError>
          {booking.finalLink && <p className="break-all">Link file: {booking.finalLink}</p>}
          <ActionButton
            variant={owed > 0 ? 'outline' : 'primary'}
            onClick={receive}
            disabled={reasons.length > 0 || receiving}
            aria-describedby={reasons.length ? 'ly-do-nhan-anh' : undefined}
          >
            {receiving ? 'Đang xác nhận…' : 'Nhận ảnh'}
          </ActionButton>
          {reasons.length > 0 && (
            <p id="ly-do-nhan-anh" className="text-muted">
              Chưa nhận ảnh được: {reasons.join(' ')}
            </p>
          )}
          <FormError>{error}</FormError>
        </>
      )}
    </section>
  )
}

// G9: khách chọn ảnh muốn chỉnh (tối đa package.editedPhotos), trả 70% và nhận ảnh.
export default function ChonAnh() {
  const { id } = useParams()
  const request = useRequest()
  const booking = useApi(`/api/bookings/${encodeURIComponent(id)}`)
  const gallery = useApi(`/api/bookings/${encodeURIComponent(id)}/gallery`)
  const [choice, setChoice] = useState(null) // null = đúng như lựa chọn đã lưu trên server
  const [viewing, setViewing] = useState(null) // vị trí ảnh đang xem lớn
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState(null)
  const [done, setDone] = useState(null)
  const g = gallery.data?.gallery
  const b = booking.data?.booking

  const picked = choice ?? new Set(g ? g.photos.filter((p) => p.selected).map((p) => p.id) : [])
  const localError =
    g && picked.size === 0
      ? 'Chọn ít nhất 1 ảnh.'
      : g && picked.size > g.maxSelect
        ? `Gói của bạn cho chọn tối đa ${g.maxSelect} ảnh, bạn đang chọn ${picked.size}.`
        : null
  const error = serverError ?? (tried || (g && picked.size > g.maxSelect) ? localError : null)

  function toggle(photoId) {
    const next = new Set(picked)
    if (next.has(photoId)) next.delete(photoId)
    else next.add(photoId)
    setChoice(next)
    setServerError(null)
    setDone(null)
  }

  async function onSubmit(e) {
    e.preventDefault()
    setTried(true)
    setServerError(null)
    setDone(null)
    if (localError) return
    setSaving(true)
    try {
      const data = await request(`/api/bookings/${encodeURIComponent(id)}/selection`, {
        method: 'PUT',
        body: { photoIds: g.photos.filter((p) => picked.has(p.id)).map((p) => p.id) },
      })
      gallery.setData(data)
      setChoice(null)
      setTried(false)
      setDone(`Đã lưu ${data.gallery.selectedCount} ảnh bạn chọn.`)
    } catch (err) {
      setServerError(err.fields?.photoIds ?? err.message)
    } finally {
      setSaving(false)
    }
  }

  function onReceived(next) {
    booking.setData({ booking: next })
    gallery.setData({ gallery: { ...g, bookingStatus: next.status, selectionLocked: true } })
    setDone('Bạn đã nhận ảnh. Booking chuyển sang Hoàn thành.')
  }

  return (
    <SimplePage title={`Chọn ảnh · ${id}`}>
      <BackLink to={`/lich-chup/${encodeURIComponent(id)}`}>Booking {id}</BackLink>
      <Done>{done}</Done>
      <div className="grid gap-6 xl:grid-cols-4">
        <section aria-labelledby="chon-anh" className="flex min-w-0 flex-col gap-4 xl:col-span-3">
          <h2 id="chon-anh" className="text-2xl">
            Ảnh preview
          </h2>
          {gallery.loading ? (
            <LoadingState label="Đang tải ảnh…" />
          ) : gallery.error ? (
            <ErrorState error={gallery.error} onRetry={gallery.reload} />
          ) : g.photos.length === 0 ? (
            <EmptyState>Studio chưa tải ảnh preview. Ảnh sẽ có ở đây sau buổi chụp.</EmptyState>
          ) : (
            <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
              <p>
                {g.selectionLocked
                  ? 'Lựa chọn đã khóa vì booking đã kết thúc.'
                  : `Gói của bạn cho chọn tối đa ${g.maxSelect} ảnh để chỉnh.`}
              </p>
              <PhotoPicker gallery={g} picked={picked} toggle={toggle} onView={setViewing} />
              {/* Dính đáy màn hình trong lúc cuộn lưới ảnh: luôn thấy đã chọn bao nhiêu và nút Lưu. */}
              <div
                className={`${CARD} sticky bottom-0 z-10 flex flex-col gap-2 border border-line p-3 md:bottom-4 md:p-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p aria-live="polite">
                    <strong>
                      Đã chọn {picked.size}/{g.maxSelect} ảnh
                    </strong>
                    {choice && <span className="text-muted"> · Chưa lưu</span>}
                  </p>
                  {!g.selectionLocked && (
                    <ActionButton
                      type="submit"
                      disabled={saving}
                      aria-describedby={error ? 'photoIds-error' : undefined}
                    >
                      {saving ? 'Đang lưu…' : 'Lưu ảnh đã chọn'}
                    </ActionButton>
                  )}
                </div>
                <FieldError id="photoIds" error={error} />
              </div>
            </form>
          )}
        </section>
        <div className="flex flex-col gap-4">
          {booking.loading ? (
            <LoadingState label="Đang tải booking…" />
          ) : booking.error ? (
            <ErrorState error={booking.error} onRetry={booking.reload} />
          ) : (
            <Finish booking={b} selectedCount={g?.selectedCount} onReceived={onReceived} />
          )}
        </div>
      </div>
      {viewing !== null && (
        <PhotoViewer gallery={g} index={viewing} setIndex={setViewing} picked={picked} toggle={toggle} />
      )}
    </SimplePage>
  )
}
