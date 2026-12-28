import { useEffect, useRef } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'
import { canBook } from '../../auth/roles.js'
import { ActionButton, ButtonLink, Eyebrow } from '../ui.jsx'
import { PACKAGE_PHOTOS } from '../packagePhotos.js'
import { formatPrice } from './price.js'

/** Nút đặt gói. Khách mới chưa có tài khoản thì tới Đăng ký, xong quay lại đúng gói này. */
export function BookPackage({ pkg, ...rest }) {
  const { user } = useAuth()
  if (!canBook(user)) return null
  const search = `?goi=${encodeURIComponent(pkg.id)}`
  const target = user
    ? { to: `/tu-van${search}` }
    : { to: '/dang-ky', state: { from: { pathname: '/tu-van', search } } }
  return (
    <ButtonLink {...target} {...rest}>
      <span>
        Đặt gói này<span className="sr-only">: {pkg.name}</span>
      </span>
    </ButtonLink>
  )
}

/** Chi tiết một gói: buổi chụp thế nào, gồm gì, trả tiền ra sao. <dialog> gốc: Esc hoặc bấm ra ngoài để đóng. */
export default function PackageDetails({ pkg, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="chi-tiet-goi"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-full max-w-2xl rounded-2xl bg-paper text-ink shadow-card"
    >
      {PACKAGE_PHOTOS[pkg.id] && (
        <img
          src={PACKAGE_PHOTOS[pkg.id]}
          alt=""
          width="1200"
          height="800"
          className="aspect-video h-auto w-full object-cover"
        />
      )}
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <div className="flex flex-col gap-2">
          <Eyebrow>{pkg.service.name}</Eyebrow>
          <h2 id="chi-tiet-goi" className="text-2xl break-words">
            {pkg.name}
          </h2>
          <p>
            <strong className="text-brand">
              {formatPrice(pkg.price)}/{pkg.service.priceUnit}
            </strong>
            <span className="text-muted">
              {' '}
              · {pkg.durationMinutes} phút · {pkg.editedPhotos} ảnh chỉnh sửa
            </span>
          </p>
        </div>
        <p className="break-words whitespace-pre-line">{pkg.description}</p>
        <div className="flex flex-col gap-2">
          <h3 className="text-lg">Trong gói có</h3>
          <ul className="flex list-disc flex-col gap-1 pl-6">
            {pkg.includes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <p className="text-muted">Cọc 30% để giữ lịch, 70% còn lại trả sau khi chọn ảnh.</p>
        <div className="flex flex-wrap gap-3">
          <BookPackage pkg={pkg} />
          <ActionButton onClick={() => ref.current.close()}>Đóng</ActionButton>
        </div>
      </div>
    </dialog>
  )
}
