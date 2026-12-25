import heroPhoto from '../../assets/img/hero.jpg'
import { useAuth } from '../../auth/AuthContext.jsx'
import { canBook } from '../../auth/roles.js'
import { ActionButton, ButtonLink, Eyebrow, CONTAINER } from '../ui.jsx'

const POINTS = ['Tư vấn trực tiếp trên web', 'Không lo trùng lịch', 'Chọn ảnh ngay trong tài khoản']

/**
 * Hero trang chủ (G1). Đặt lịch mở /tu-van (G3); khách chưa đăng nhập qua /dang-nhap rồi quay lại.
 * Nút cuộn trong trang là <button>, không dùng href="#…" vì HashRouter coi đó là một route.
 */
export default function Hero({ onSeePackages }) {
  const { user } = useAuth()
  return (
    <section aria-labelledby="hero-title" className="bg-ink-2 text-paper">
      <div className={`${CONTAINER} grid gap-8 py-12 xl:grid-cols-2 xl:items-center xl:gap-12 xl:py-16`}>
        <div className="flex min-w-0 flex-col gap-6">
          <Eyebrow tone="light">Studio ảnh tốt nghiệp &amp; chân dung</Eyebrow>
          <h1 id="hero-title" className="text-4xl text-balance md:text-5xl xl:text-6xl">
            Lưu lại ngày <em className="text-gold-light">ra trường</em> theo cách của bạn
          </h1>
          <p className="max-w-xl text-sand">
            Kỷ yếu lớp, tốt nghiệp, chân dung CV. Tư vấn ngay trên web, chốt lịch rõ ràng, chọn ảnh trong tài khoản của
            bạn.
          </p>
          <div className="flex flex-wrap gap-3">
            {canBook(user) && (
              <ButtonLink to="/tu-van" variant="gold">
                Đặt lịch
              </ButtonLink>
            )}
            <ActionButton variant="light" onClick={onSeePackages}>
              Xem gói chụp
            </ActionButton>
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
        <img
          src={heroPhoto}
          alt="Tân cử nhân đội mũ, nhìn từ sau lưng, trước bậc thềm dẫn lên trường"
          width="1600"
          height="1066"
          fetchPriority="high"
          className="aspect-3/2 h-auto w-full rounded-2xl object-cover"
        />
      </div>
    </section>
  )
}
