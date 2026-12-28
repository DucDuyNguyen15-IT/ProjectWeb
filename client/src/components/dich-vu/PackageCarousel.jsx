import { useState } from 'react'
import { CARD, Eyebrow } from '../ui.jsx'
import { PACKAGE_PHOTOS } from '../packagePhotos.js'
import PackageDetails, { BookPackage } from './PackageDetails.jsx'
import { formatPrice } from './price.js'

/** Một lượt đủ các gói. copy: bản lặp để vòng chạy liền mạch, ẩn với trình đọc màn hình và phím Tab. */
function PackageRow({ packages, onOpen, copy = false }) {
  return (
    <ul
      aria-hidden={copy || undefined}
      className={`flex gap-4 pr-4 xl:gap-6 xl:pr-6 ${copy ? 'hidden md:flex md:motion-reduce:hidden' : 'md:motion-reduce:flex-wrap'}`}
    >
      {packages.map((p) => (
        <li key={p.id} className={`${CARD} relative flex w-72 shrink-0 flex-col overflow-hidden md:w-80`}>
          {PACKAGE_PHOTOS[p.id] && (
            <img
              src={PACKAGE_PHOTOS[p.id]}
              alt=""
              width="1200"
              height="800"
              loading="lazy"
              className="aspect-3/2 h-auto w-full object-cover"
            />
          )}
          <div className="flex flex-1 flex-col gap-3 p-4 md:p-6">
            <Eyebrow>{p.service.name}</Eyebrow>
            <h3 className="text-lg break-words xl:text-xl">{p.name}</h3>
            <p>
              <strong className="text-brand">
                {formatPrice(p.price)}/{p.service.priceUnit}
              </strong>
              <span className="text-muted">
                {' '}
                · {p.durationMinutes} phút · {p.editedPhotos} ảnh chỉnh sửa
              </span>
            </p>
            <ul className="flex list-disc flex-col gap-1 pl-6 text-muted">
              {p.includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap gap-2">
              <BookPackage pkg={p} variant="outline" tabIndex={copy ? -1 : undefined} />
              <button
                type="button"
                onClick={() => onOpen(p)}
                tabIndex={copy ? -1 : undefined}
                className="min-h-11 px-2 text-brand underline underline-offset-4"
              >
                Xem chi tiết<span className="sr-only">: {p.name}</span>
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * 360: đứng yên, vuốt ngang để xem. Từ 768: trôi liên tục sang phải (animate-marquee trong index.css),
 * đứng lại khi rê chuột, nhấn giữ hoặc Tab vào thẻ để kịp đọc và bấm. Máy bật "giảm chuyển động": xếp đủ các gói.
 * Bản lặp đứng trước bản thật: bản thật luôn nằm từ mép trái trở đi nên trình duyệt cuộn tới được khi Tab.
 */
export default function PackageCarousel({ packages }) {
  const [open, setOpen] = useState(null)
  return (
    <>
      <div
        className="group -mx-4 overflow-x-auto px-4 pb-8 md:mx-0 md:overflow-hidden md:px-0"
        // Tab tới thẻ đang khuất một phần thì cuộn cho thấy cả thẻ; rời đi thì trả về chỗ cũ.
        // Chỉ khi dùng bàn phím: bấm chuột mà thẻ trượt đi thì mất cú bấm.
        onFocus={(e) => {
          if (e.target.matches(':focus-visible'))
            e.target.closest('li').scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.scrollLeft = 0
        }}
      >
        <div className="flex w-max group-focus-within:paused group-hover:paused group-active:paused md:animate-marquee md:motion-reduce:w-full md:motion-reduce:animate-none">
          <PackageRow packages={packages} onOpen={setOpen} copy />
          <PackageRow packages={packages} onOpen={setOpen} />
        </div>
      </div>
      {open && <PackageDetails pkg={open} onClose={() => setOpen(null)} />}
    </>
  )
}
