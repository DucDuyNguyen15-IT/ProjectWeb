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
// also: màn con không nằm dưới `to` nhưng vẫn sáng mục này.
export const ROLE_LINKS = {
  guest: [{ to: '/', label: 'Dịch vụ', end: true }],
  customer: [
    { to: '/', label: 'Dịch vụ', end: true },
    { to: '/tu-van', label: 'Tư vấn' },
    { to: '/lich-chup', label: 'Lịch chụp', also: '/thanh-toan/' },
    { to: '/tai-khoan', label: 'Tài khoản' },
  ],
  admin: [
    { to: '/admin/hoi-thoai', label: 'Hội thoại' },
    { to: '/admin/booking', label: 'Booking' },
    { to: '/admin/lich', label: 'Lịch tuần' },
    { to: '/admin/goi', label: 'Gói và giá' },
  ],
  staff: [{ to: '/nhan-vien/viec', label: 'Việc của tôi', also: '/nhan-vien/booking/' }],
  superadmin: [
    { to: '/superadmin/admin', label: 'Tài khoản admin' },
    { to: '/superadmin/cai-dat', label: 'Cài đặt' },
  ],
}

/** Ai thấy nút đặt lịch: khách hàng và khách chưa đăng nhập. Quyền thật do server kiểm tra. */
export const canBook = (user) => !user || user.role === 'customer'
