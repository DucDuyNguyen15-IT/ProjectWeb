import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router'
import { useAuth } from './auth/AuthContext.jsx'
import { ProtectedRoute } from './auth/ProtectedRoute.jsx'
import { SimplePage } from './components/layout.jsx'
import { ErrorState, LoadingState } from './components/DataState.jsx'
import DichVu from './pages/DichVu.jsx'
import HoiThoai from './pages/HoiThoai.jsx'
import LichChup from './pages/LichChup.jsx'
import DangNhap from './pages/DangNhap.jsx'
import TaiKhoan from './pages/TaiKhoan.jsx'
import KhongTimThay from './pages/KhongTimThay.jsx'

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

// Route PA#2 (/, /hoi-thoai, /lich-chup) giữ tạm; bước G1–G11 thay dần bằng màn đọc API.
// Trang chủ của admin, staff, superadmin (ROLE_HOME) thêm vào ở bước của chúng.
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
          <Route path="/hoi-thoai" element={<HoiThoai />} />
          <Route path="/lich-chup" element={<LichChup />} />
          <Route path="*" element={<KhongTimThay />} />
        </Routes>
      </AuthGate>
    </>
  )
}
