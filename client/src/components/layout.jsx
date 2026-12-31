import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME, ROLE_LABEL, ROLE_LINKS } from '../auth/roles.js'
import { Avatar, CONTAINER, Eyebrow } from './ui.jsx'

// Header, footer và khung trang dùng chung.
// Không có menu gập: mọi link luôn hiện ở cả 3 độ rộng.

function Logo({ to, tone }) {
  return (
    <Link to={to} className={`inline-flex min-h-11 flex-none items-center font-serif text-2xl ${tone}`}>
      Grad<em>Studio</em>
    </Link>
  )
}

function navLinkClass(active, tone, idle) {
  return `inline-flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 px-1 ${
    active ? `border-gold font-semibold ${tone}` : `border-transparent hover:border-line-strong ${idle}`
  }`
}

/** Header dùng chung, đọc useAuth(): khách vãng lai → Dịch vụ + Đăng nhập; đã đăng nhập → link
 *  của vai trò (ROLE_LINKS), tên và nút Đăng xuất. 360: 2 hàng; từ 768: 1 hàng; từ 1280 có thêm avatar và vai trò. */
export function SiteHeader({ dark = false }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const tone = dark ? 'text-paper' : 'text-ink'
  const idle = dark ? 'text-sand' : 'text-muted'
  const links = ROLE_LINKS[user?.role ?? 'guest']

  const [failed, setFailed] = useState(false)

  async function signOut() {
    setFailed(false)
    try {
      await logout()
      navigate('/')
    } catch {
      setFailed(true)
    }
  }

  return (
    <header className={dark ? '' : 'border-b border-line bg-paper'}>
      {failed && (
        <p role="alert" className={`${CONTAINER} pt-3 font-semibold ${tone}`}>
          Chưa đăng xuất được, bạn vẫn đang đăng nhập. Kiểm tra mạng rồi bấm Đăng xuất lần nữa.
        </p>
      )}
      <div
        className={`${CONTAINER} flex flex-col gap-1 py-2 md:flex-row md:items-center md:justify-between md:gap-6 md:py-3`}
      >
        <div className="flex items-center justify-between gap-3 md:contents">
          <Logo to={user ? ROLE_HOME[user.role] : '/'} tone={tone} />
          {user ? (
            <div className={`flex min-w-0 items-center gap-2 md:order-last xl:gap-3 ${tone}`}>
              <Link
                to="/ho-so"
                title={`Hồ sơ của ${user.name}`}
                className="flex min-h-11 min-w-0 items-center gap-2 underline-offset-4 hover:underline"
              >
                <span className="hidden xl:inline-flex">
                  <Avatar size="sm">{user.name.charAt(0)}</Avatar>
                </span>
                <span className="flex min-w-0 flex-col">
                  <strong className="truncate">{user.name}</strong>
                  <span className={`hidden text-sm xl:block ${idle}`}>{ROLE_LABEL[user.role]}</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={signOut}
                className={`inline-flex min-h-11 items-center whitespace-nowrap px-2 font-semibold underline ${tone}`}
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <Link
              to="/dang-nhap"
              className={`inline-flex min-h-11 items-center font-semibold underline md:order-last ${tone}`}
            >
              Đăng nhập
            </Link>
          )}
        </div>
        <nav aria-label="Điều hướng chính" className="md:flex-none">
          <ul className="flex flex-wrap gap-x-2 gap-y-1 md:gap-x-4 xl:gap-x-8">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    navLinkClass(isActive || (l.also && pathname.startsWith(l.also)), tone, idle)
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

const GUEST_ACCOUNT_LINKS = [
  { to: '/dang-nhap', label: 'Đăng nhập' },
  { to: '/dang-ky', label: 'Đăng ký' },
]

const FOOTER_LINK =
  'inline-flex min-h-11 items-center whitespace-nowrap text-sand underline-offset-4 hover:text-paper hover:underline focus-visible:outline-gold-light'

/** Footer dùng chung: thương hiệu, link theo vai trò (ROLE_LINKS), liên hệ. 360: link xếp hàng ngang cho gọn. */
export function SiteFooter() {
  const { user } = useAuth()
  // Tải lỗi thì chỉ bỏ dòng giờ mở cửa, không báo lỗi ở chân trang.
  const hours = useApi('/api/opening-hours').data?.openingHours
  const links = user ? ROLE_LINKS[user.role] : [...ROLE_LINKS.guest, ...GUEST_ACCOUNT_LINKS]

  return (
    <footer className="bg-ink text-sand">
      <div className={`${CONTAINER} flex flex-col gap-6 py-8 md:flex-row md:gap-12 md:py-12 xl:gap-16`}>
        <div className="flex flex-col items-start gap-1 md:flex-1">
          <Logo to={user ? ROLE_HOME[user.role] : '/'} tone="text-cream focus-visible:outline-gold-light" />
          <p className="max-w-xs">
            Studio ảnh tốt nghiệp và chân dung tại <span className="whitespace-nowrap">TP. Hồ Chí Minh</span>.
          </p>
        </div>
        <nav aria-label="Điều hướng cuối trang" className="md:pt-3">
          <Eyebrow tone="light">Danh mục</Eyebrow>
          <ul className="mt-1 flex flex-wrap gap-x-4 md:mt-2 md:flex-col">
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className={FOOTER_LINK}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="md:pt-3">
          <Eyebrow tone="light">Liên hệ</Eyebrow>
          <address className="mt-1 flex flex-wrap gap-x-6 not-italic md:mt-2 md:flex-col md:items-start">
            <a href="tel:+84909123456" className={FOOTER_LINK}>
              0909 123 456
            </a>
            <a href="mailto:hello@gradstudio.vn" className={FOOTER_LINK}>
              hello@gradstudio.vn
            </a>
          </address>
          <p className="flex min-h-11 items-center whitespace-nowrap">
            {hours && `Mở cửa ${hours.open}–${hours.close} mỗi ngày`}
          </p>
        </div>
      </div>
      <div className="border-t border-ink-2">
        <p className={`${CONTAINER} py-4 text-sm`}>© {new Date().getFullYear()} GradStudio. Bảo lưu mọi quyền.</p>
      </div>
    </footer>
  )
}

/** Khung chung của một màn: header → main → footer; header mặc định là SiteHeader. */
export function PageShell({ title, header = <SiteHeader />, children }) {
  // Đặt document.title thay vì render <title>: React 19 sẽ chèn thêm một <title> thứ hai vào <head>
  // (index.html đã có sẵn một cái), W3C báo lỗi.
  useEffect(() => {
    document.title = `${title} · GradStudio`
  }, [title])

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      {header}
      <main className="appear flex flex-1 flex-col">{children}</main>
      <SiteFooter />
    </div>
  )
}

/** Màn đơn giản: khung chung + đúng một <h1> + nội dung. Dùng cho đăng nhập, 404, không có quyền… */
export function SimplePage({ title, children }) {
  return (
    <PageShell title={title}>
      <div className={`${CONTAINER} flex flex-col gap-6 py-8 md:py-12`}>
        <h1 className="text-3xl xl:text-5xl">{title}</h1>
        {children}
      </div>
    </PageShell>
  )
}
