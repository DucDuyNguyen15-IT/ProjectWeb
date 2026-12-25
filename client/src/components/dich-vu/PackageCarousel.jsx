import kyYeuLop from '../../assets/img/ky-yeu.jpg'
import kyYeuTronNgay from '../../assets/img/ky-yeu-tron-ngay.jpg'
import totNghiep from '../../assets/img/tot-nghiep.jpg'
import totNghiepGiaDinh from '../../assets/img/tot-nghiep-gia-dinh.jpg'
import chanDung from '../../assets/img/chan-dung.jpg'
import chanDungNangCao from '../../assets/img/chan-dung-nang-cao.jpg'
import { useAuth } from '../../auth/AuthContext.jsx'
import { canBook } from '../../auth/roles.js'
import { ButtonLink, CARD, Eyebrow } from '../ui.jsx'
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

/** Một lượt đủ các gói. copy: bản lặp để vòng chạy liền mạch, ẩn với trình đọc màn hình và phím Tab. */
function PackageRow({ packages, bookable, copy = false }) {
  return (
    <ul
      aria-hidden={copy || undefined}
      className={`flex gap-4 pr-4 xl:gap-6 xl:pr-6 ${copy ? 'motion-reduce:hidden' : 'motion-reduce:flex-wrap'}`}
    >
      {packages.map((p) => (
        <li key={p.id} className={`${CARD} relative flex w-72 shrink-0 flex-col overflow-hidden md:w-80`}>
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
            {bookable && (
              <ButtonLink
                to={`/tu-van?goi=${p.id}`}
                variant="outline"
                className="mt-auto self-start"
                tabIndex={copy ? -1 : undefined}
              >
                <span>
                  Đặt gói này<span className="sr-only">: {p.name}</span>
                </span>
              </ButtonLink>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * Các gói trôi liên tục sang phải (animate-marquee trong index.css), không nút, không thanh cuộn.
 * Đứng lại khi rê chuột, nhấn giữ hoặc Tab vào thẻ để kịp đọc và bấm. Máy bật "giảm chuyển động": đứng yên, xếp đủ 6 gói.
 * Bản lặp đứng trước bản thật: bản thật luôn nằm từ mép trái trở đi nên trình duyệt cuộn tới được khi Tab.
 */
export default function PackageCarousel({ packages }) {
  const { user } = useAuth()
  const bookable = canBook(user)
  return (
    <div
      className="group overflow-hidden pb-8"
      // Tab tới thẻ đang khuất làm trình duyệt cuộn khung này; rời đi thì trả về chỗ cũ.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.scrollLeft = 0
      }}
    >
      <div className="flex w-max animate-marquee group-focus-within:paused group-hover:paused group-active:paused motion-reduce:w-full motion-reduce:animate-none">
        <PackageRow packages={packages} bookable={bookable} copy />
        <PackageRow packages={packages} bookable={bookable} />
      </div>
    </div>
  )
}
