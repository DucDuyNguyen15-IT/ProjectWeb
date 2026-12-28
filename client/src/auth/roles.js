// Trang chủ của từng vai trò (docs/PHAN-CONG.md, brief.md Prompt 2).
export const ROLE_HOME = {
  customer: '/tai-khoan',
  admin: '/admin/hoi-thoai',
  staff: '/nhan-vien/viec',
  superadmin: '/superadmin/admin',
}

export const ROLE_LABEL = {
  customer: 'Khách hàng',
  admin: 'Quản lý studio',
  staff: 'Nhân viên',
  superadmin: 'Superadmin',
}

// Link trên header theo vai trò. Chỉ ghi màn đã có trong App.jsx; mỗi bước thêm màn của mình vào đây.
// short: nhãn ngắn dưới 1280, để các link của khách nằm gọn một hàng.
export const ROLE_LINKS = {
  guest: [{ to: '/', label: 'Dịch vụ', end: true }],
  customer: [
    { to: '/', label: 'Dịch vụ', end: true },
    { to: '/tu-van', label: 'Chat với studio', short: 'Chat' },
    { to: '/lich-chup', label: 'Lịch chụp' },
    { to: '/tai-khoan', label: 'Tài khoản' },
  ],
  admin: [
    { to: '/admin/hoi-thoai', label: 'Hội thoại' },
    { to: '/admin/booking', label: 'Booking' },
  ],
  staff: [{ to: '/nhan-vien/viec', label: 'Việc của tôi' }],
  superadmin: [
    { to: '/superadmin/admin', label: 'Tài khoản admin' },
    { to: '/superadmin/cai-dat', label: 'Cài đặt' },
  ],
}

/** Ai thấy nút đặt lịch: khách hàng và khách chưa đăng nhập. Quyền thật do server kiểm tra. */
export const canBook = (user) => !user || user.role === 'customer'
