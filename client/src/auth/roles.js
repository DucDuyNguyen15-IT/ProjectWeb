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
export const ROLE_LINKS = {
  guest: [{ to: '/', label: 'Dịch vụ', end: true }],
  customer: [
    { to: '/', label: 'Dịch vụ', end: true },
    { to: '/tu-van', label: 'Chat với studio' },
    { to: '/tai-khoan', label: 'Tài khoản' },
  ],
  admin: [{ to: '/admin/hoi-thoai', label: 'Hội thoại' }],
  staff: [],
  superadmin: [],
}
