import { Navigate, useLocation } from 'react-router'
import { useAuth } from './AuthContext.jsx'
import { ROLE_HOME, ROLE_LABEL } from './roles.js'
import { SimplePage } from '../components/layout.jsx'
import { ButtonLink } from '../components/ui.jsx'

// Chưa đăng nhập → /dang-nhap, nhớ trang đang mở (pathname + search) trong state.from.
// Vừa tự đăng xuất → về /. Sai vai trò → màn "Không có quyền", không tự chuyển đi.
export function ProtectedRoute({ roles, children }) {
  const { user, signedOut } = useAuth()
  const location = useLocation()

  if (!user && signedOut) return <Navigate to="/" replace />
  if (!user) return <Navigate to="/dang-nhap" replace state={{ from: location }} />

  if (!roles.includes(user.role)) {
    return (
      <SimplePage title="Không có quyền">
        <p>
          Trang này dành cho {roles.map((r) => ROLE_LABEL[r]).join(', ')}. Bạn đang đăng nhập với vai trò{' '}
          {ROLE_LABEL[user.role]}.
        </p>
        <p>
          <ButtonLink to={ROLE_HOME[user.role]}>Về trang của tôi</ButtonLink>
        </p>
      </SimplePage>
    )
  }

  return children
}
