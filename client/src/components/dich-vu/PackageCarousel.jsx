import { useEffect, useRef, useState } from 'react'
import kyYeuLop from '../../assets/img/ky-yeu.jpg'
import kyYeuTronNgay from '../../assets/img/ky-yeu-tron-ngay.jpg'
import totNghiep from '../../assets/img/tot-nghiep.jpg'
import totNghiepGiaDinh from '../../assets/img/tot-nghiep-gia-dinh.jpg'
import chanDung from '../../assets/img/chan-dung.jpg'
import chanDungNangCao from '../../assets/img/chan-dung-nang-cao.jpg'
import { useAuth } from '../../auth/AuthContext.jsx'
import { canBook } from '../../auth/roles.js'
import { ActionButton, ButtonLink, CARD, Eyebrow } from '../ui.jsx'
import { formatPrice } from './price.js'

// Ảnh trang trí theo gói. Gói không có ở đây vẫn hiện, chỉ không có ảnh.
const PHOTOS = {
  'pkg-ky-yeu-lop': kyYeuLop,
  'pkg-ky-yeu-tron-ngay': kyYeuTronNgay,
  'pkg-tn-premium': totNghiep,
  'pkg-tn-gia-dinh': totNghiepGiaDinh,
  'pkg-cv-co-ban': chanDung,
  'pkg-cv-nang-cao': chanDungNangCao,
}

const STEP_MS = 4000
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Cuộn băng chuyền tới gói kế bên; hết đầu này thì vòng sang đầu kia. Chỉ cuộn băng chuyền, không cuộn trang. */
function scrollByCard(track, direction) {
  const cards = [...track.children]
  const offsets = cards.map((c) => c.offsetLeft - cards[0].offsetLeft)
  const x = track.scrollLeft
  const end = track.scrollWidth - track.clientWidth
  let left
  if (direction > 0) left = x >= end - 4 ? 0 : (offsets.find((o) => o > x + 4) ?? 0)
  else left = x <= 4 ? end : (offsets.findLast((o) => o < x - 4) ?? 0)
  track.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' })
}

/**
 * Mỗi gói một thẻ, tự chạy sang gói sau mỗi 4 giây. Dừng khi rê chuột, khi Tab vào thẻ, khi bấm Tạm dừng,
 * và khi khách tự vuốt hoặc bấm nút. Máy bật "giảm chuyển động" thì không tự chạy.
 */
export default function PackageCarousel({ packages }) {
  const { user } = useAuth()
  const track = useRef(null)
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (!playing || held) return
    const timer = setInterval(() => scrollByCard(track.current, 1), STEP_MS)
    return () => clearInterval(timer)
  }, [playing, held])

  const go = (direction) => {
    setPlaying(false)
    scrollByCard(track.current, direction)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* relative: giữ chữ sr-only của các thẻ bên trong băng chuyền, nếu không cả trang cuộn ngang. */}
      <ul
        ref={track}
        tabIndex={0}
        aria-label="Các gói chụp, cuộn ngang để xem thêm"
        className="relative flex snap-x gap-4 overflow-x-auto pb-4 xl:gap-6"
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
        onTouchStart={() => setPlaying(false)}
      >
        {packages.map((p) => (
          <li
            key={p.id}
            className={`${CARD} flex shrink-0 basis-5/6 snap-start flex-col overflow-hidden md:basis-2/5 xl:basis-3/10`}
          >
            {PHOTOS[p.id] && (
              <img
                src={PHOTOS[p.id]}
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
              {canBook(user) && (
                <ButtonLink to={`/tu-van?goi=${p.id}`} variant="outline" className="mt-auto self-start">
                  <span>
                    Đặt gói này<span className="sr-only">: {p.name}</span>
                  </span>
                </ButtonLink>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <ActionButton aria-label="Gói trước" onClick={() => go(-1)}>
          ←
        </ActionButton>
        <ActionButton onClick={() => setPlaying((v) => !v)}>{playing ? 'Tạm dừng' : 'Tự chạy'}</ActionButton>
        <ActionButton aria-label="Gói sau" onClick={() => go(1)}>
          →
        </ActionButton>
      </div>
    </div>
  )
}
