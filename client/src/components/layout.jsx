import { useEffect } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME, ROLE_LABEL, ROLE_LINKS } from '../auth/roles.js'
import { Avatar, Chip, CONTAINER } from './ui.jsx'
import { Bell } from './Icons.jsx'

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
  return `inline-flex min-h-11 items-center gap-2 border-b-2 px-1 ${
    active ? `border-gold font-semibold ${tone}` : `border-transparent ${idle}`
  }`
}

/** Header dùng chung, đọc useAuth(): khách vãng lai → Dịch vụ + Đăng nhập; đã đăng nhập → link
 *  của vai trò (ROLE_LINKS), tên, vai trò và nút Đăng xuất. 360: 2 hàng; từ 768: 1 hàng. */
export function SiteHeader({ dark = false }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const tone = dark ? 'text-paper' : 'text-ink'
  const idle = dark ? 'text-sand' : 'text-muted'
  const links = ROLE_LINKS[user?.role ?? 'guest']

  function signOut() {
    navigate('/')
    logout()
  }

  return (
    <header className={dark ? '' : 'border-b border-line bg-paper'}>
      <div className={`${CONTAINER} flex flex-col gap-1 py-2 md:flex-row md:items-center md:justify-between md:gap-6 md:py-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3 md:contents">
          <Logo to={user ? ROLE_HOME[user.role] : '/'} tone={tone} />
          {user ? (
            <div className={`flex items-center gap-3 md:order-last ${tone}`}>
              <p className="flex items-center gap-2">
                <Avatar size="sm">{user.name.charAt(0)}</Avatar>
                <span className="flex flex-col">
                  <strong>{user.name}</strong>
                  <span className={`text-sm ${idle}`}>{ROLE_LABEL[user.role]}</span>
                </span>
              </p>
              <button type="button" onClick={signOut} className={`inline-flex min-h-11 items-center px-2 font-semibold underline ${tone}`}>
                Đăng xuất
              </button>
            </div>
          ) : (
            <Link to="/dang-nhap" className={`inline-flex min-h-11 items-center font-semibold underline md:order-last ${tone}`}>
              Đăng nhập
            </Link>
          )}
        </div>
        <nav aria-label="Điều hướng chính">
          <ul className="flex flex-wrap gap-x-6 gap-y-1 md:gap-8">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end} className={({ isActive }) => navLinkClass(isActive, tone, idle)}>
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

// Mục menu Admin chưa nối (Not wired yet): chỉ hiển thị chữ.
const ADMIN_TEXT_ITEMS = ['Booking', 'Lịch studio', 'Tài nguyên', 'Nhân sự']

/** Header Admin (Màn 2). 360 và 768: 2 hàng (menu ở dưới); 1280: 1 hàng. */
export function AdminHeader() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex w-full max-w-page flex-col gap-1 px-4 py-2 md:px-8 xl:flex-row xl:items-center xl:justify-between xl:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3 xl:contents">
          <div className="flex items-center gap-2">
            <Logo to="/hoi-thoai" tone="text-ink" />
            <Chip tone="sand">Studio</Chip>
          </div>
          <div className="flex items-center gap-3 xl:order-last">
            <button
              type="button"
              disabled
              aria-label="Thông báo"
              className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink"
            >
              <Bell />
            </button>
            <p className="flex items-center gap-2">
              <Avatar tone="ink">T</Avatar>
              <span className="flex flex-col">
                {/* 360: chỉ hiện avatar, tên vẫn đọc được bằng trình đọc màn hình */}
                <strong className="sr-only md:not-sr-only">Thảo</strong>
                <span className="hidden text-sm text-muted md:block">Quản lý studio</span>
              </span>
            </p>
          </div>
        </div>
        <nav aria-label="Điều hướng quản lý">
          <ul className="grid grid-cols-3 gap-x-2 md:flex md:flex-wrap md:gap-6">
            <li className="flex justify-center">
              <NavLink to="/hoi-thoai" className={({ isActive }) => navLinkClass(isActive, 'text-ink', 'text-muted')}>
                Hội thoại
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-brand text-sm text-on-brand">
                  3<span className="sr-only"> hội thoại mới</span>
                </span>
              </NavLink>
            </li>
            {ADMIN_TEXT_ITEMS.map((t) => (
              <li key={t} className="flex min-h-11 items-center justify-center px-1 text-muted">{t}</li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="bg-ink py-8 md:py-12">
      <div className={`${CONTAINER} grid gap-6 md:grid-cols-3 md:gap-8`}>
        <div className="flex flex-col gap-2">
          <p className="font-serif text-2xl text-cream">Grad<em>Studio</em></p>
          <p className="text-sand">Studio ảnh tốt nghiệp và chân dung tại TP. Hồ Chí Minh.</p>
        </div>
        <div className="flex flex-col gap-2 text-sand">
          <p className="font-semibold text-cream">Liên hệ</p>
          <p>Hotline 0909 123 456</p>
          <p>hello@gradstudio.vn</p>
          <p>Mở cửa 08:00–20:00 mỗi ngày</p>
        </div>
        <div className="flex flex-col gap-2 text-sand">
          <p className="font-semibold text-cream">Về trang này</p>
          <p>Ảnh minh họa từ Unsplash.</p>
          <p>Đồ án CSC13008 · Nhóm 24120184 – 24120294.</p>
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
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
    </div>
  )
}

/** Màn đơn giản: khung chung + đúng một <h1> + nội dung. Dùng cho đăng nhập, 404, không có quyền… */
export function SimplePage({ title, children }) {
  return (
    <PageShell title={title}>
      <div className={`${CONTAINER} flex flex-col gap-6 py-8 md:py-12`}>
        <h1 className="font-serif text-3xl">{title}</h1>
        {children}
      </div>
    </PageShell>
  )
}
