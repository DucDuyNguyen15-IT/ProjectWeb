import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router'
import { useAuth } from './auth/AuthContext.jsx'
import { ProtectedRoute } from './auth/ProtectedRoute.jsx'
import { SimplePage } from './components/layout.jsx'
import { ErrorState, LoadingState } from './components/DataState.jsx'
import DichVu from './pages/DichVu.jsx'
import LichChup from './pages/LichChup.jsx'
import DangNhap from './pages/DangNhap.jsx'
import TaiKhoan from './pages/TaiKhoan.jsx'
import KhongTimThay from './pages/KhongTimThay.jsx'
import TuVan from './pages/TuVan.jsx'
import AdminHoiThoai from './pages/AdminHoiThoai.jsx'
import AdminHoiThoaiChiTiet from './pages/AdminHoiThoaiChiTiet.jsx'

// Sang màn mới thì về đầu trang (HashRouter không tự làm việc này).
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// Mở app có sẵn token: chờ GET /api/auth/me xong mới render route, để route bảo vệ biết vai trò.
function AuthGate({ children }) {
  const { status, error, retry } = useAuth()
  if (status === 'checking')
    return (
      <SimplePage title="Đang mở GradStudio">
        <LoadingState label="Đang kiểm tra phiên đăng nhập…" />
      </SimplePage>
    )
  if (status === 'error')
    return (
      <SimplePage title="Không kiểm tra được phiên đăng nhập">
        <ErrorState error={error} onRetry={retry} />
      </SimplePage>
    )
  return children
}

// /lich-chup còn là màn PA#2, G7 (Dự) thay. Trang chủ staff, superadmin thêm ở G8, G11.
export default function App() {
  return (
    <>
      <ScrollToTop />
      <AuthGate>
        <Routes>
          <Route path="/" element={<DichVu />} />
          <Route path="/dang-nhap" element={<DangNhap />} />
          <Route
            path="/tai-khoan"
            element={
              <ProtectedRoute roles={['customer']}>
                <TaiKhoan />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tu-van"
            element={
              <ProtectedRoute roles={['customer']}>
                <TuVan />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/hoi-thoai"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminHoiThoai />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/hoi-thoai/:id"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminHoiThoaiChiTiet />
              </ProtectedRoute>
            }
          />
          <Route path="/lich-chup" element={<LichChup />} />
          <Route path="*" element={<KhongTimThay />} />
        </Routes>
      </AuthGate>
    </>
  )
}
