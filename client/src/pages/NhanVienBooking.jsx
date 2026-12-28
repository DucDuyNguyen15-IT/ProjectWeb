import { useRef, useState } from 'react'
import { useParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { SilkBar } from '../components/Loading.jsx'
import { FieldError } from '../components/Field.jsx'
import { ActionButton, CARD, INVALID } from '../components/ui.jsx'
import {
  CustomerPhone,
  BackLink,
  Done,
  FormError,
  SlotList,
  StatusChip,
  dayText,
} from '../components/booking/shared.jsx'
import { Check } from '../components/Icons.jsx'
import { AuthImage } from '../components/AuthImage.jsx'

// Giới hạn của POST /api/bookings/:id/previews (08-jobs.md).
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024
const MAX_FILES = 20

const sizeText = (n) =>
  n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

export function checkFiles(files) {
  if (files.length === 0) return 'Chọn ít nhất một ảnh.'
  if (files.length > MAX_FILES) return `Mỗi lần tải tối đa ${MAX_FILES} ảnh, bạn đang chọn ${files.length}.`
  const badType = files.find((f) => !TYPES.includes(f.type))
  if (badType) return `${badType.name}: chỉ nhận ảnh JPEG, PNG hoặc WebP.`
  const tooBig = files.find((f) => f.size > MAX_BYTES)
  if (tooBig) return `${tooBig.name}: mỗi ảnh tối đa 5 MB (ảnh này ${sizeText(tooBig.size)}).`
  return null
}

/** Form chọn file + tải lên. Sai loại / quá 5 MB / quá 20 file → báo ngay dưới ô, không gửi request. */
function UploadForm({ bookingId, onUploaded }) {
  const request = useRequest()
  const input = useRef(null)
  const [files, setFiles] = useState([])
  const [tried, setTried] = useState(false)
  const [serverError, setServerError] = useState(null)
  const [formError, setFormError] = useState(null)
  const [sending, setSending] = useState(false)
  const localError = checkFiles(files)
  const error = serverError ?? (tried ? localError : null)

  function onPick(e) {
    setFiles(Array.from(e.target.files))
    setServerError(null)
    setFormError(null)
  }

  async function onSubmit(e) {
    e.preventDefault()
    setTried(true)
    setServerError(null)
    setFormError(null)
    if (localError) return
    const body = new FormData()
    files.forEach((f) => body.append('photos', f))
    setSending(true)
    try {
      const data = await request(`/api/bookings/${encodeURIComponent(bookingId)}/previews`, { method: 'POST', body })
      onUploaded(data)
      setFiles([])
      setTried(false)
      input.current.value = ''
    } catch (err) {
      // 400 fields.photos (tên file sai) và 413 (quá dung lượng) hiện cạnh ô chọn file.
      if (err.fields?.photos || err.status === 413) setServerError(err.fields?.photos ?? err.message)
      else setFormError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className={`${CARD} flex flex-col gap-4 self-start p-4 md:p-6`}>
      <h2 className="text-2xl">Thêm ảnh preview</h2>
      <div className="flex flex-col gap-2">
        <label htmlFor="photos" className="font-semibold">
          Chọn ảnh
        </label>
        <input
          ref={input}
          id="photos"
          name="photos"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={onPick}
          aria-describedby={`photos-hint${error ? ' photos-error' : ''}`}
          aria-invalid={error ? true : undefined}
          className={`min-h-11 w-full min-w-0 rounded-2xl border border-line-strong bg-paper p-2 file:mr-3 file:rounded-full file:border file:border-solid file:border-brand file:bg-paper file:px-4 file:py-1 file:font-semibold file:text-brand ${INVALID}`}
        />
        <p id="photos-hint" className="text-muted">
          JPEG, PNG hoặc WebP; tối đa 5 MB mỗi ảnh, 20 ảnh mỗi lần.
        </p>
        <FieldError id="photos" error={error} />
      </div>
      {files.length > 0 && (
        <ul className="flex flex-col gap-1 text-muted">
          {files.map((f) => (
            <li key={`${f.name}-${f.size}`} className="break-words">
              {f.name} · {sizeText(f.size)}
            </li>
          ))}
        </ul>
      )}
      <FormError>{formError}</FormError>
      {sending && <SilkBar />}
      <ActionButton type="submit" variant="primary" busy={sending} className="self-start">
        {sending ? 'Đang tải ảnh lên…' : 'Tải ảnh lên'}
      </ActionButton>
    </form>
  )
}

/** Lưới ảnh preview; khung 4:3 giữ chỗ trước khi ảnh tải. Ảnh khách chọn có viền và nhãn: đó là ảnh phải chỉnh. */
export function PhotoFigure({ photo }) {
  return (
    <figure className="relative flex flex-col gap-1">
      <AuthImage
        src={photo.url}
        alt={`Ảnh preview ${photo.name}`}
        loading="lazy"
        className={`aspect-4/3 h-auto w-full max-w-full rounded-lg bg-sand object-cover${photo.selected ? ' ring-4 ring-brand' : ''}`}
      />
      {photo.selected && (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-1 text-sm font-semibold text-on-brand">
          <Check size="size-4" /> Khách chọn
        </span>
      )}
      <figcaption className="break-words text-sm text-muted">{photo.name}</figcaption>
    </figure>
  )
}

// G8: nhân viên được giao xem booking và tải ảnh preview (GET /api/bookings/:id, GET …/gallery, POST …/previews).
export default function NhanVienBooking() {
  const { id } = useParams()
  const booking = useApi(`/api/bookings/${encodeURIComponent(id)}`)
  const gallery = useApi(`/api/bookings/${encodeURIComponent(id)}/gallery`)
  const [done, setDone] = useState(null)
  const b = booking.data?.booking
  const g = gallery.data?.gallery

  function onUploaded({ photos }) {
    gallery.setData({ gallery: { ...g, photos: g.photos.concat(photos.map((p) => ({ ...p, selected: false }))) } })
    setDone(`Đã thêm ${photos.length} ảnh.`)
  }

  return (
    <SimplePage title={`Ảnh preview · ${id}`}>
      <BackLink to="/nhan-vien/viec">Việc của tôi</BackLink>
      {booking.loading ? (
        <LoadingState shape="lines" label="Đang tải booking…" />
      ) : booking.error ? (
        <ErrorState error={booking.error} onRetry={booking.reload} />
      ) : (
        <section aria-labelledby="tom-tat" className="flex flex-col gap-2">
          <h2 id="tom-tat" className="flex flex-wrap items-center gap-2 text-2xl">
            {b.package.name} <StatusChip>{b.status}</StatusChip>
          </h2>
          <p className="break-words">
            Khách {b.customer.name} · {dayText(b.date)}
          </p>
          <CustomerPhone phone={b.customer.phone} />
          <SlotList booking={b} />
        </section>
      )}
      <Done>{done}</Done>
      <div className="grid gap-6 xl:grid-cols-3">
        {b?.status === 'Đã đặt lịch' ? (
          <UploadForm bookingId={id} onUploaded={onUploaded} />
        ) : (
          b && <p>Chỉ tải ảnh lên được khi booking Đã đặt lịch.</p>
        )}
        <section aria-labelledby="anh-booking" className="flex flex-col gap-4 xl:col-span-2">
          <h2 id="anh-booking" className="text-2xl">
            Ảnh trong booking{g ? ` (${g.photos.length})` : ''}
          </h2>
          {gallery.loading ? (
            <LoadingState shape="photos" label="Đang tải ảnh…" />
          ) : gallery.error ? (
            <ErrorState error={gallery.error} onRetry={gallery.reload} />
          ) : g.photos.length === 0 ? (
            <EmptyState>Booking chưa có ảnh preview nào.</EmptyState>
          ) : (
            <>
              <p>
                {g.selectedCount > 0
                  ? `Khách đã chọn ${g.selectedCount}/${g.maxSelect} ảnh để chỉnh, xếp ở đầu danh sách.`
                  : 'Khách chưa chọn ảnh nào để chỉnh.'}
              </p>
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {[...g.photos]
                  .sort((x, y) => y.selected - x.selected)
                  .map((p) => (
                    <li key={p.id}>
                      <PhotoFigure photo={p} />
                    </li>
                  ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </SimplePage>
  )
}
