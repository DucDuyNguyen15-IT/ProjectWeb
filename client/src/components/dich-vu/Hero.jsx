import { useAuth } from '../../auth/AuthContext.jsx'
import { ActionButton, ButtonLink, Eyebrow, CONTAINER } from '../ui.jsx'

const POINTS = ['Tư vấn trực tiếp trên web', 'Không lo trùng lịch', 'Chọn ảnh ngay trong tài khoản']

/**
 * Lời chào của trang chủ (G1), chặng đầu của cảnh 3D trong Story.jsx: chữ bên trái (phía trên ở 360 và 768).
 * Chat với studio nằm ở /tu-van (G3), chỉ dành cho khách đã đăng nhập.
 * Nút cuộn trong trang là <button>, không dùng href="#…" vì HashRouter coi đó là một route.
 */
export default function Hero({ onSeePackages }) {
  const { user } = useAuth()
  return (
    <section aria-labelledby="hero-title" data-chapter className="story-hero">
      <div className={`${CONTAINER} rise flex h-full flex-col gap-4 pt-6 md:gap-6 md:pt-12 xl:justify-center xl:pt-0`}>
        <Eyebrow tone="light">Studio ảnh tốt nghiệp &amp; chân dung</Eyebrow>
        <h1
          id="hero-title"
          className="max-w-2xl text-4xl leading-tight text-balance md:text-6xl xl:text-7xl xl:leading-tight"
        >
          Lưu lại ngày <em className="text-gold-light">ra trường</em> theo cách của bạn
        </h1>
        <p className="max-w-xl text-sand md:text-lg xl:max-w-lg">
          Kỷ yếu lớp, tốt nghiệp, chân dung CV. Tư vấn ngay trên web, chốt lịch rõ ràng, chọn ảnh trong tài khoản của
          bạn.
        </p>
        <div className="flex flex-wrap gap-3">
          <ActionButton variant="cream" onClick={onSeePackages}>
            Xem gói chụp
          </ActionButton>
          {!user && (
            <ButtonLink to="/dang-nhap" variant="light">
              Đăng nhập để chat với studio
            </ButtonLink>
          )}
          {user?.role === 'customer' && (
            <ButtonLink to="/tu-van" variant="light">
              Chat với studio
            </ButtonLink>
          )}
        </div>
        <ul className="hidden max-w-xl flex-wrap gap-x-6 gap-y-2 text-sand xl:flex">
          {POINTS.map((p) => (
            <li key={p} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2 rounded-full bg-gold-light" />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
