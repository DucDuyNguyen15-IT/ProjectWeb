import { useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME, ROLE_LABEL, ROLE_LINKS } from '../auth/roles.js'
import { Avatar, CONTAINER } from './ui.jsx'

// Header, footer và khung trang dùng chung.
// Không có menu gập: mọi link luôn hiện ở cả 3 độ rộng.

function Logo({ to, tone }) {
  return (
    <Link to={to} className={`inline-flex min-h-11 items-center font-serif text-2xl ${tone}`}>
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

  function signOut() {
    navigate('/')
    logout()
  }

  return (
    <header className={dark ? '' : 'border-b border-line bg-paper'}>
      <div
        className={`${CONTAINER} flex flex-col gap-1 py-2 md:flex-row md:items-center md:justify-between md:gap-6 md:py-3`}
      >
        <div className="flex items-center justify-between gap-3 md:contents">
          <Logo to={user ? ROLE_HOME[user.role] : '/'} tone={tone} />
          {user ? (
            <div className={`flex min-w-0 items-center gap-2 md:order-last xl:gap-3 ${tone}`}>
              <p className="flex min-w-0 items-center gap-2">
                <span className="hidden xl:inline-flex">
                  <Avatar size="sm">{user.name.charAt(0)}</Avatar>
                </span>
                <span className="flex min-w-0 flex-col">
                  <strong className="truncate" title={user.name}>
                    {user.name}
                  </strong>
                  <span className={`hidden text-sm xl:block ${idle}`}>{ROLE_LABEL[user.role]}</span>
                </span>
              </p>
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

export function SiteFooter() {
  return (
    <footer className="bg-ink py-6 md:py-12">
      <div className={`${CONTAINER} grid gap-3 md:grid-cols-3 md:gap-8`}>
        <div className="flex flex-col gap-2">
          <p className="font-serif text-2xl text-cream">
            Grad<em>Studio</em>
          </p>
          <p className="text-sand">Studio ảnh tốt nghiệp và chân dung tại TP. Hồ Chí Minh.</p>
        </div>
        {/* 360: các dòng xếp liền nhau, bỏ tiêu đề nhóm để chân trang không chiếm cả màn hình. */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sand md:flex-col md:gap-2">
          <p className="hidden font-semibold text-cream md:block">Liên hệ</p>
          <p>Hotline 0909 123 456</p>
          <p>hello@gradstudio.vn</p>
          <p>Mở cửa 08:00–20:00 mỗi ngày</p>
        </div>
        <div className="flex flex-col gap-1 text-sm text-sand md:gap-2 md:text-base">
          <p className="hidden font-semibold text-cream md:block">Về trang này</p>
          <p>Ảnh là hình minh họa, không dùng ảnh người thật.</p>
          <p>Đồ án CSC13008 · Nhóm 24120288 – 24120294.</p>
        </div>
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

/** Màn đơn giản: khung chung + đúng một <h1> + nội dung. back: link quay lại, luôn nằm trên tiêu đề.
 * narrow: trang chỉ có một việc (404, kết quả thanh toán…), cột hẹp đứng giữa như trang đăng nhập. */
export function SimplePage({ title, back, narrow = false, children }) {
  return (
    <PageShell title={title}>
      <div
        className={`${narrow ? 'mx-auto w-full max-w-2xl flex-1 px-4 md:justify-center md:px-8' : CONTAINER} flex flex-col gap-6 py-8 md:py-12`}
      >
        <div className="flex flex-col gap-1">
          {back}
          <h1 className="text-3xl xl:text-5xl">{title}</h1>
        </div>
        {children}
      </div>
    </PageShell>
  )
}
