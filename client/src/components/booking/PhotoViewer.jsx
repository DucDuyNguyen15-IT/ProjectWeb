import { useEffect, useRef } from 'react'
import { AuthImage } from '../AuthImage.jsx'
import { ActionButton } from '../ui.jsx'

/** Xem ảnh lớn và chọn ngay trong đó. <dialog> gốc: Esc đóng, nền bị khóa. Phím ← → chuyển ảnh. */
export function PhotoViewer({ gallery, index, setIndex, picked, toggle, onClose }) {
  const ref = useRef(null)
  const { photos, maxSelect, selectionLocked } = gallery
  const photo = photos[index]
  const over = picked.size > maxSelect

  useEffect(() => {
    ref.current.showModal()
  }, [])

  const go = (step) => setIndex((index + step + photos.length) % photos.length)

  function onKeyDown(e) {
    if (e.key === 'ArrowLeft') go(-1)
    if (e.key === 'ArrowRight') go(1)
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="xem-anh"
      onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-full max-w-3xl rounded-2xl border border-line bg-paper text-ink shadow-card"
    >
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <h2 id="xem-anh" aria-live="polite" className="min-w-0 break-words text-xl md:text-2xl">
            Ảnh {index + 1}/{photos.length}
            <span className="sr-only"> {photo.name}</span>
          </h2>
          <ActionButton onClick={() => ref.current.close()}>Đóng</ActionButton>
        </div>
        <AuthImage
          key={photo.id}
          src={photo.url}
          alt={`Ảnh preview ${photo.name}`}
          className="aspect-4/3 h-auto w-full rounded-xl bg-sand object-contain"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-sand-soft p-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
            <input
              type="checkbox"
              className="size-5 accent-brand"
              checked={picked.has(photo.id)}
              disabled={selectionLocked}
              onChange={() => toggle(photo.id)}
            />
            Chọn ảnh này
          </label>
          <p aria-live="polite" className={over ? 'font-semibold text-danger' : 'text-muted'}>
            Đã chọn {picked.size}/{maxSelect} ảnh
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={() => go(-1)}>← Ảnh trước</ActionButton>
          <ActionButton onClick={() => go(1)}>Ảnh sau →</ActionButton>
        </div>
      </div>
    </dialog>
  )
}
