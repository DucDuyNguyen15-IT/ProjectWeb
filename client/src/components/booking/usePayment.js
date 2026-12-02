import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useRequest } from '../../auth/AuthContext.jsx'

// Trang kết quả: API thêm ?paymentId=… vào đường dẫn này (06-payments.md).
export const RETURN_URL = '/#/thanh-toan/ket-qua'

/**
 * Đi tới URL do API trả về, như khi chuyển sang / quay lại từ cổng thanh toán.
 * Route trong app ("/#/…") → navigate (không reload); URL ngoài app (cổng thật ở PA#4) → trình duyệt mở.
 * Đây là một trong các ngoại lệ được phép của CLAUDE.md ("khi tới cổng thanh toán thử").
 */
export function useGoTo() {
  const navigate = useNavigate()
  return (url) => {
    if (url.startsWith('/#/')) navigate(url.slice(2))
    else window.location.assign(url)
  }
}

/** Bắt đầu một lần thanh toán (POST /api/bookings/:id/payments) rồi chuyển sang cổng thanh toán thử. */
export function usePayment(bookingId) {
  const request = useRequest()
  const goTo = useGoTo()
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState(null)

  async function pay(type) {
    setPaying(true)
    setError(null)
    try {
      const data = await request(`/api/bookings/${encodeURIComponent(bookingId)}/payments`, {
        method: 'POST',
        body: { type, returnUrl: RETURN_URL },
      })
      goTo(data.redirectUrl)
    } catch (e) {
      setError(e.message)
      setPaying(false)
    }
  }

  return { pay, paying, error }
}
