import heroPhoto from '../../assets/img/hero.jpg'
import { useAuth } from '../../auth/AuthContext.jsx'
import { canBook } from '../../auth/roles.js'
import { ActionButton, ButtonLink, Eyebrow, CONTAINER } from '../ui.jsx'

export const POINTS = ['Tư vấn trực tuyến', 'Không lo trùng lịch', 'Chọn ảnh trong tài khoản']

/**
 * Hero trang chủ (G1). Đặt lịch mở /tu-van (G3); khách chưa đăng nhập qua /dang-ky rồi quay lại.
 * Ảnh phủ kín khung, kể cả sau header (header của trang chủ nằm đè lên, xem DichVu.jsx).
 * Nút cuộn trong trang là <button>, không dùng href="#…" vì HashRouter coi đó là một route.
 */
export default function Hero({ onSeePackages }) {
  const { user } = useAuth()
  return (
    <section aria-labelledby="hero-title" className="relative flex min-h-dvh items-center bg-ink text-paper">
      <img
        src={heroPhoto}
        alt="Tân cử nhân đội mũ, nhìn từ sau lưng, trước bậc thềm dẫn lên trường"
        width="2000"
        height="1333"
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover"
      />
      {/* Lớp phủ để chữ đạt tương phản 4.5:1 trên ảnh sáng: đều ở màn hẹp, đậm bên trái từ 1280. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-ink/80 xl:bg-transparent xl:bg-linear-to-r xl:from-ink/90 xl:via-ink/70 xl:to-ink/30"
      />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-ink/80 to-transparent" />
      <div className={`${CONTAINER} relative py-16`}>
        <div className="flex max-w-2xl min-w-0 flex-col gap-6 pt-12">
          <Eyebrow tone="light">Studio ảnh tốt nghiệp &amp; chân dung</Eyebrow>
          <h1 id="hero-title" className="text-4xl text-balance md:text-5xl xl:text-6xl">
            Lưu lại ngày <em className="text-gold-light">ra trường</em> theo cách của bạn
          </h1>
          <p className="max-w-xl text-sand">Kỷ yếu lớp, tốt nghiệp, chân dung CV.</p>
          <div className="flex flex-wrap gap-3">
            {canBook(user) && (
              <ButtonLink
                to={user ? '/tu-van' : '/dang-ky'}
                state={user ? undefined : { from: { pathname: '/tu-van', search: '' } }}
                variant="gold"
              >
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
      </div>
    </section>
  )
}
