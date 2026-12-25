import { useEffect, useRef } from 'react'
import { AuthImage } from '../AuthImage.jsx'
import { ActionButton } from '../ui.jsx'

/**
 * Xem một ảnh preview cỡ lớn. <dialog> gốc: giữ focus bên trong, Esc để đóng, đóng xong focus về nút đã bấm.
 * Phím mũi tên trái/phải đổi ảnh.
 */
export default function PhotoViewer({ gallery, index, setIndex, picked, toggle }) {
  const ref = useRef(null)
  const { photos } = gallery
  const photo = photos[index]
  const on = picked.has(photo.id)

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])

  const go = (step) => setIndex((index + step + photos.length) % photos.length)

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') go(1)
    if (e.key === 'ArrowLeft') go(-1)
  }

  return (
    <dialog
      ref={ref}
      aria-label={`Xem ảnh ${photo.name}`}
      onClose={() => setIndex(null)}
      onKeyDown={onKeyDown}
      className="m-auto w-full max-w-3xl rounded-2xl bg-paper p-4 text-ink backdrop:bg-ink/80"
    >
      <div className="flex flex-col gap-3">
        <AuthImage
          src={photo.url}
          alt={`Ảnh preview ${photo.name}`}
          className="aspect-4/3 h-auto w-full rounded-lg bg-sand object-contain"
        />
        <p aria-live="polite" className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <span className="break-words">
            {photo.name} ({index + 1}/{photos.length})
          </span>
          <strong>
            Đã chọn {picked.size}/{gallery.maxSelect} ảnh
          </strong>
        </p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <ActionButton onClick={() => go(-1)}>Ảnh trước</ActionButton>
          <ActionButton onClick={() => go(1)}>Ảnh sau</ActionButton>
          {!gallery.selectionLocked && (
            <ActionButton variant={on ? 'outline' : 'primary'} onClick={() => toggle(photo.id)}>
              {on ? 'Bỏ chọn' : 'Chọn ảnh'}
            </ActionButton>
          )}
          <ActionButton onClick={() => ref.current.close()}>Đóng</ActionButton>
        </div>
      </div>
    </dialog>
  )
}
