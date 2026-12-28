import { useEffect, useState } from 'react'
import { useRequest } from '../../auth/AuthContext.jsx'

/**
 * Bắt đầu một lần thanh toán (POST /api/bookings/:id/payments, 06-payments.md) rồi chuyển trình duyệt
 * tới trang VNPay sandbox trong redirectUrl. window.location là ngoại lệ được phép của CLAUDE.md
 * (tới cổng thanh toán). VNPay trả về /thanh-toan/ket-qua → route /#/thanh-toan/ket-qua.
 */
export function usePayment(bookingId) {
  const request = useRequest()
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState(null)
  // refused: server từ chối vì trạng thái (409), vd. giờ đã có khách khác giữ hoặc đang trả. Mời nhắn studio.
  const [refused, setRefused] = useState(false)

  // Bấm Back từ VNPay: trình duyệt khôi phục nguyên trang (bfcache), nút phải bấm lại được.
  useEffect(() => {
    const onShow = (e) => e.persisted && setPaying(false)
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  async function pay(type) {
    setPaying(true)
    setError(null)
    setRefused(false)
    try {
      const data = await request(`/api/bookings/${encodeURIComponent(bookingId)}/payments`, {
        method: 'POST',
        body: { type, exclusive: true }, // mỗi lúc một người trả: tab khác mở lại đúng giao dịch, khách khác phải chờ
      })
      window.location.assign(data.redirectUrl)
    } catch (e) {
      setError(e.fields?.type ?? e.message)
      setRefused(e.status === 409)
      setPaying(false)
    }
  }

  return { pay, paying, error, refused }
}
