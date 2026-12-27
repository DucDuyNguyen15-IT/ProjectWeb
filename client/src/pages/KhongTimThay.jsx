import { useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_HOME } from '../auth/roles.js'
import { SimplePage } from '../components/layout.jsx'
import { ART } from '../components/art.js'
import { ButtonLink, CARD } from '../components/ui.jsx'

// 404 cho mọi đường dẫn lạ.
export default function KhongTimThay() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  return (
    <SimplePage title="Không tìm thấy trang" narrow>
      <div className={`${CARD} flex flex-col items-center gap-4 p-6 text-center md:p-8`}>
        <img src={ART.cap} alt="" aria-hidden="true" className="empty-art" />
        <p>
          Không có trang nào ở đường dẫn <code className="rounded-lg bg-sand px-2 py-1 break-all">{pathname}</code>.
        </p>
        <p>
          <ButtonLink to={user ? ROLE_HOME[user.role] : '/'}>Về trang chủ</ButtonLink>
        </p>
      </div>
    </SimplePage>
  )
}
