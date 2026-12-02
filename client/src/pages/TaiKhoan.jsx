import { useAuth } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { ButtonLink } from '../components/ui.jsx'

// /tai-khoan: trang chủ của khách. G7 (Dự) thêm danh sách nhắc lịch ở đây (07-reminders.md).
export default function TaiKhoan() {
  const { user } = useAuth()
  return (
    <SimplePage title="Tài khoản của tôi">
      <p className="text-lg">Chào {user.name}</p>
      <ul className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        <li>
          <ButtonLink to="/" variant="outline">Xem gói chụp và chat với studio</ButtonLink>
        </li>
        <li>
          <ButtonLink to="/lich-chup" variant="outline">Lịch chụp của tôi</ButtonLink>
        </li>
      </ul>
    </SimplePage>
  )
}
