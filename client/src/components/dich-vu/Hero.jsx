import { useAuth } from '../../auth/AuthContext.jsx'
import { ActionButton, ButtonLink, Eyebrow, CONTAINER } from '../ui.jsx'
import Hero3D from './Hero3D.jsx'

const POINTS = ['Tư vấn trực tiếp trên web', 'Không lo trùng lịch', 'Chọn ảnh ngay trong tài khoản']

/**
 * Hero trang chủ (G1): chữ bên trái, cảnh 3D bên phải (dưới chữ ở 360 và 768).
 * Chat với studio nằm ở /tu-van (G3), chỉ dành cho khách đã đăng nhập.
 * Nút cuộn trong trang là <button>, không dùng href="#…" vì HashRouter coi đó là một route.
 */
export default function Hero({ photos, onSeePackages }) {
  const { user } = useAuth()
  return (
    <section aria-labelledby="hero-title" className="hero overflow-hidden text-paper">
      <div className={`${CONTAINER} grid items-center gap-6 pt-8 md:pt-12 xl:grid-cols-2 xl:gap-0 xl:pt-0`}>
        <div className="relative z-10 flex min-w-0 flex-col gap-6">
          <Eyebrow tone="light">Studio ảnh tốt nghiệp &amp; chân dung</Eyebrow>
          <h1 id="hero-title" className="text-5xl leading-tight text-balance md:text-6xl xl:text-7xl xl:leading-tight">
            Lưu lại ngày <em className="text-gold-light">ra trường</em> theo cách của bạn
          </h1>
          <p className="max-w-xl text-lg text-sand xl:max-w-lg">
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
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sand">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-gold-light" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <Hero3D photos={photos} />
      </div>
    </section>
  )
}
