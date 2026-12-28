import { useState } from 'react'
import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { FieldError } from '../components/Field.jsx'
import { Check, Expand } from '../components/Icons.jsx'
import { ActionButton, CARD } from '../components/ui.jsx'
import { BackLink, Done, FormError, StatusChip, formatMoney } from '../components/booking/shared.jsx'
import { BookingSteps } from '../components/booking/BookingSteps.jsx'
import { PhotoViewer } from '../components/booking/PhotoViewer.jsx'
import { usePayment } from '../components/booking/usePayment.js'
import { PendingPayment } from '../components/booking/PendingPayment.jsx'
import { AuthImage } from '../components/AuthImage.jsx'

/** Lưới ảnh: bấm vào ảnh là chọn (checkbox thật phủ kín ảnh, ẩn khỏi mắt), nút góc dưới để xem lớn. */
function PhotoPicker({ gallery, picked, toggle }) {
  const locked = gallery.selectionLocked
  const [open, setOpen] = useState(null)

  // Đóng thì focus về nút của ảnh đang xem.
  function close() {
    document.getElementById(`xem-${open}`)?.focus()
    setOpen(null)
  }

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Ảnh preview</legend>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        {gallery.photos.map((p, i) => {
          const on = picked.has(p.id)
          return (
            <li key={p.id} className="relative">
              <label
                className={`relative block rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink ${
                  locked ? '' : 'cursor-pointer'
                } ${on ? 'ring-4 ring-brand' : ''}`}
              >
                {/* scroll-mb: ảnh được Tab tới không nằm khuất sau thanh Lưu. */}
                <input
                  type="checkbox"
                  aria-label={`Chọn ${p.name}`}
                  className="pointer-events-none absolute inset-0 size-full scroll-mb-16 opacity-0"
                  checked={on}
                  disabled={locked}
                  onChange={() => toggle(p.id)}
                />
                <AuthImage
                  src={p.url}
                  alt={`Ảnh preview ${p.name}`}
                  loading="lazy"
                  className="aspect-4/3 h-auto w-full max-w-full rounded-lg bg-sand object-cover"
                />
                {on ? (
                  <span
                    aria-hidden="true"
                    className="pop absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-1 text-sm font-semibold text-on-brand"
                  >
                    <Check size="size-4" /> Đã chọn
                  </span>
                ) : (
                  !locked && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 left-2 size-6 rounded-full border-2 border-paper bg-ink/40"
                    />
                  )
                )}
              </label>
              <button
                type="button"
                id={`xem-${i}`}
                aria-label={`Xem lớn ${p.name}`}
                title="Xem lớn"
                onClick={() => setOpen(i)}
                className="absolute right-1 bottom-1 inline-flex size-11 scroll-mb-16 items-center justify-center rounded-full bg-ink/80 text-paper hover:bg-ink"
              >
                <Expand />
              </button>
            </li>
          )
        })}
      </ul>
      {open !== null && (
        <PhotoViewer
          gallery={gallery}
          index={open}
          setIndex={setOpen}
          picked={picked}
          toggle={toggle}
          onClose={close}
        />
      )}
    </fieldset>
  )
}

/**
 * Bước cuối: trả phần còn lại, link file, Nhận ảnh (POST …/receive).
 * selectedCount = null: không tải được gallery nên chưa biết; vẫn cho trả, server kiểm tra (R6).
 */
function Finish({ booking, selectedCount, unsaved, onReceived }) {
  const request = useRequest()
  const { pay, paying, error: payError, pending } = usePayment(booking.id)
  const [receiving, setReceiving] = useState(false)
  const [error, setError] = useState(null)
  const owed = booking.price - booking.paidAmount
  const reasons = []
  if (!booking.finalLinkReady) reasons.push('Studio chưa gửi link file ảnh.')
  if (owed > 0) reasons.push(`Còn ${formatMoney(owed)} chưa thanh toán.`)
  if (unsaved) reasons.push('Bạn chưa lưu ảnh vừa chọn.')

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
        <p>Chưa nhận ảnh được.</p>
      ) : (
        <>
          {pending && <PendingPayment pending={pending} />}
          {owed > 0 && selectedCount !== 0 && !pending && (
            <ActionButton variant={unsaved ? 'outline' : 'primary'} onClick={() => pay('remaining')} busy={paying}>
              {paying ? 'Đang chuyển tới trang thanh toán…' : `Thanh toán phần còn lại · ${formatMoney(owed)}`}
            </ActionButton>
          )}
          {owed > 0 && selectedCount === 0 && (
            <p className="text-muted">Còn lại {formatMoney(owed)}, trả sau khi chọn ảnh.</p>
          )}
          {/* 409 của server (buổi chụp chưa xong, chưa chọn ảnh — R6) hiện nguyên văn cạnh nút. */}
          <FormError>{payError}</FormError>
          {booking.finalLinkReady && <p>File ảnh đã sẵn sàng.</p>}
          <ActionButton
            variant={owed > 0 ? 'outline' : 'primary'}
            onClick={receive}
            busy={receiving}
            disabled={reasons.length > 0}
            aria-describedby={reasons.length ? 'ly-do-nhan-anh' : undefined}
          >
            {receiving ? 'Đang xác nhận…' : 'Nhận ảnh'}
          </ActionButton>
          {reasons.length > 0 && (
            <p id="ly-do-nhan-anh" className="text-muted">
              Chưa nhận ảnh được: {reasons.join(' ')}
            </p>
          )}
          {reasons.length === 0 && <p className="text-muted">Nhận ảnh rồi thì không đổi được ảnh đã chọn.</p>}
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
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState(null)
  const [done, setDone] = useState(null)
  const g = gallery.data?.gallery
  const b = booking.data?.booking

  const picked = choice ?? new Set(g ? g.photos.filter((p) => p.selected).map((p) => p.id) : [])
  const unsaved = g && g.photos.some((p) => p.selected !== picked.has(p.id))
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
    // Gallery tải lỗi thì không có gì để khóa; Thử lại sẽ lấy trạng thái mới.
    if (g) gallery.setData({ gallery: { ...g, bookingStatus: next.status, selectionLocked: true } })
    setDone('Đã xác nhận nhận ảnh.')
  }

  return (
    <SimplePage title={`Chọn ảnh · ${id}`}>
      <BackLink to={`/lich-chup/${encodeURIComponent(id)}`}>Booking {id}</BackLink>
      <Done>{done}</Done>
      {b && g && b.status !== 'Đã hủy' && <BookingSteps booking={b} gallery={g} />}
      <div className="grid gap-6 xl:grid-cols-4">
        <section aria-labelledby="chon-anh" className="flex min-w-0 flex-col gap-4 xl:col-span-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="chon-anh" className="text-2xl">
              Ảnh preview{g ? ` (${g.photos.length})` : ''}
            </h2>
            {g?.photos.length > 0 && (
              <p>
                {g.selectionLocked
                  ? 'Lựa chọn đã khóa vì booking đã kết thúc.'
                  : `Bấm vào ảnh để chọn, tối đa ${g.maxSelect} ảnh.`}
              </p>
            )}
          </div>
          {gallery.loading ? (
            <LoadingState shape="photos" label="Đang tải ảnh…" />
          ) : gallery.error ? (
            <ErrorState error={gallery.error} onRetry={gallery.reload} />
          ) : g.photos.length === 0 ? (
            <EmptyState>Ảnh preview sẽ có sau buổi chụp.</EmptyState>
          ) : (
            <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
              <PhotoPicker gallery={g} picked={picked} toggle={toggle} />
              <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t border-line bg-cream px-4 py-3">
                <FieldError id="photoIds" error={error} />
                <div className="flex items-center justify-between gap-2">
                  <p aria-live="polite" className="font-semibold">
                    Đã chọn {picked.size}/{g.maxSelect}
                    {unsaved && <span className="block text-sm text-muted">Chưa lưu</span>}
                  </p>
                  {!g.selectionLocked && (
                    <ActionButton
                      type="submit"
                      variant={unsaved ? 'primary' : 'outline'}
                      className="flex-none"
                      busy={saving}
                      aria-describedby={error ? 'photoIds-error' : undefined}
                    >
                      {saving ? 'Đang lưu…' : 'Lưu ảnh đã chọn'}
                    </ActionButton>
                  )}
                </div>
              </div>
            </form>
          )}
        </section>
        {/* Đã lưu ảnh thì việc tiếp theo nằm ở đây: dưới 1280 đưa lên trước lưới ảnh. */}
        <div
          className={`flex flex-col gap-4 xl:sticky xl:top-4 xl:order-none xl:self-start ${g?.selectedCount > 0 ? 'order-first' : ''}`}
        >
          {booking.loading || gallery.loading ? (
            <LoadingState shape="card" label="Đang tải booking…" />
          ) : booking.error ? (
            <ErrorState error={booking.error} onRetry={booking.reload} />
          ) : (
            <Finish
              key={g?.selectedCount}
              booking={b}
              selectedCount={g?.selectedCount ?? null}
              unsaved={unsaved}
              onReceived={onReceived}
            />
          )}
        </div>
      </div>
    </SimplePage>
  )
}
