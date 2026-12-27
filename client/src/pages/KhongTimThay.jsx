import { useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME } from '../auth/roles.js'
import { SimplePage } from '../components/layout.jsx'
import { ButtonLink, CARD } from '../components/ui.jsx'

// 404 cho mọi đường dẫn lạ.
export default function KhongTimThay() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  return (
    <SimplePage title="Không tìm thấy trang" narrow>
      <div className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
        <p>
          Không có trang nào ở đường dẫn <code className="break-all">{pathname}</code>.
        </p>
        <p>
          <ButtonLink to={user ? ROLE_HOME[user.role] : '/'}>Về trang chủ</ButtonLink>
        </p>
      </div>
    </SimplePage>
  )
}
