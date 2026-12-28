import AdminGoi from './pages/AdminGoi.jsx'
import AdminLich from './pages/AdminLich.jsx'
import HoSo from './pages/HoSo.jsx'
import QuenMatKhau from './pages/QuenMatKhau.jsx'
import { useEffect, useRef } from 'react'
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
import LichChupChiTiet from './pages/LichChupChiTiet.jsx'
import KetQuaThanhToan from './pages/KetQuaThanhToan.jsx'
import ChonAnh from './pages/ChonAnh.jsx'
import NhanVienViec from './pages/NhanVienViec.jsx'
import NhanVienBooking from './pages/NhanVienBooking.jsx'
import AdminBooking from './pages/AdminBooking.jsx'
import AdminBookingChiTiet from './pages/AdminBookingChiTiet.jsx'
import SuperadminAdmin from './pages/SuperadminAdmin.jsx'
import SuperadminCaiDat from './pages/SuperadminCaiDat.jsx'

// Sang màn mới thì về đầu trang và focus vào <h1> cho bàn phím, trình đọc màn hình (HashRouter không tự làm).
function ScrollToTop() {
  const { pathname } = useLocation()
  const last = useRef(pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
    if (last.current === pathname) return // lần mở app đầu tiên
    last.current = pathname
    const h1 = document.querySelector('h1')
    h1?.setAttribute('tabindex', '-1')
    h1?.focus({ preventScroll: true })
  }, [pathname])
  return null
}

// Mở app khi đang có phiên: chờ GET /api/auth/me xong mới render route, để route bảo vệ biết vai trò.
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

export default function App() {
  return (
    <>
      <ScrollToTop />
      <AuthGate>
        <Routes>
          <Route path="/" element={<DichVu />} />
          <Route element={<DangNhap />}>
            <Route path="/dang-nhap" />
            <Route path="/dang-ky" />
          </Route>
          <Route path="/quen-mat-khau" element={<QuenMatKhau />} />
          <Route
            path="/ho-so"
            element={
              <ProtectedRoute roles={['customer', 'admin', 'staff', 'superadmin']}>
                <HoSo />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/lich"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminLich />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/goi"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminGoi />
              </ProtectedRoute>
            }
          />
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
          <Route
            path="/lich-chup"
            element={
              <ProtectedRoute roles={['customer']}>
                <LichChup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lich-chup/:id"
            element={
              <ProtectedRoute roles={['customer']}>
                <LichChupChiTiet />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lich-chup/:id/anh"
            element={
              <ProtectedRoute roles={['customer']}>
                <ChonAnh />
              </ProtectedRoute>
            }
          />
          <Route
            path="/thanh-toan/ket-qua"
            element={
              <ProtectedRoute roles={['customer']}>
                <KetQuaThanhToan />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nhan-vien/viec"
            element={
              <ProtectedRoute roles={['staff']}>
                <NhanVienViec />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nhan-vien/booking/:id"
            element={
              <ProtectedRoute roles={['staff']}>
                <NhanVienBooking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/booking"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminBooking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/booking/:id"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminBookingChiTiet />
              </ProtectedRoute>
            }
          />
          <Route
            path="/superadmin/admin"
            element={
              <ProtectedRoute roles={['superadmin']}>
                <SuperadminAdmin />
              </ProtectedRoute>
            }
          />
          <Route
            path="/superadmin/cai-dat"
            element={
              <ProtectedRoute roles={['superadmin']}>
                <SuperadminCaiDat />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<KhongTimThay />} />
        </Routes>
      </AuthGate>
    </>
  )
}
