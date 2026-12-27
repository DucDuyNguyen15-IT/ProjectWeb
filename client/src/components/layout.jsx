import { useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME, ROLE_LABEL, ROLE_LINKS } from '../auth/roles.js'
import { ART } from './art.js'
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

function navLinkClass(active, tone, idle, dark) {
  return `inline-flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 px-1 ${
    active
      ? `border-gold font-semibold ${tone}`
      : `border-transparent ${dark ? 'hover:border-sand/50' : 'hover:border-line-strong'} ${idle}`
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
    <header className={dark ? 'site-header-dark bg-ink' : 'border-b border-line bg-paper'}>
      <div
        className={`${CONTAINER} flex flex-col gap-1 py-2 md:flex-row md:items-center md:justify-between md:gap-6 md:py-3`}
      >
        <div className="flex items-center justify-between gap-3 md:contents">
          <Logo to={user ? ROLE_HOME[user.role] : '/'} tone={tone} />
          {user ? (
            <div className={`flex min-w-0 items-center gap-2 md:order-last xl:gap-3 ${tone}`}>
              <p className="flex min-w-0 items-center gap-2">
                <span className="hidden xl:inline-flex">
                  <Avatar size="sm" tone={dark ? 'gold' : 'sand'}>
                    {user.name.charAt(0)}
                  </Avatar>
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
                    navLinkClass(isActive || (l.also && pathname.startsWith(l.also)), tone, idle, dark)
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

/** Khung chung của một màn: header → main → footer; header mặc định là SiteHeader tối nối liền với band. */
export function PageShell({ title, header = <SiteHeader dark />, children }) {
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

/** Dải tiêu đề tối đầu mỗi trang con, nằm trong <main> để h1 thuộc landmark nội dung. */
export function PageBand({ title, back, intro, actions, art, compact = false, narrow = false, children }) {
  const width = narrow ? 'mx-auto w-full max-w-2xl px-4 md:px-8' : CONTAINER
  const pad = compact ? 'pt-2 pb-12 md:pt-3' : 'pt-3 pb-12 md:pt-4 xl:pt-6 xl:pb-12'
  return (
    <div className="hero text-paper">
      <div className={`${width} flex items-center justify-between gap-6 ${pad}`}>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {back}
          <h1
            className={
              compact
                ? 'text-3xl leading-tight text-balance xl:text-4xl xl:leading-tight'
                : 'text-3xl leading-tight text-balance md:text-4xl xl:text-6xl xl:leading-tight'
            }
          >
            {title}
          </h1>
          {intro && <p className="max-w-2xl text-sand">{intro}</p>}
          {children}
        </div>
        {(actions || (!compact && art && ART[art])) && (
          <div className="flex flex-none items-center gap-6">
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
            {!compact && art && ART[art] && (
              <img src={ART[art]} alt="" aria-hidden="true" className="band-art hidden flex-none xl:block" />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** Màn đơn giản: khung chung + band tối chứa đúng một <h1> + nội dung đè nhẹ (-mt-8) lên band. */
export function SimplePage({ title, back, intro, actions, art, compact = false, narrow = false, children }) {
  const width = narrow ? 'mx-auto w-full max-w-2xl px-4 md:px-8' : CONTAINER
  return (
    <PageShell title={title}>
      <PageBand title={title} back={back} intro={intro} actions={actions} art={art} compact={compact} narrow={narrow} />
      <div className={`${width} relative z-10 -mt-8 flex flex-1 flex-col gap-6 pb-12 md:gap-8 md:pb-16`}>
        {children}
      </div>
    </PageShell>
  )
}
