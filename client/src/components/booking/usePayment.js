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
  // refused: server từ chối vì trạng thái (409), vd. giờ đã có khách khác giữ. Bấm lại không ích gì, cần nhắn studio.
  const [refused, setRefused] = useState(false)

  // Có khách khác đang trả cọc cho cùng giờ: giữ lại link VNPay, hỏi khách trước (OthersPaying).
  const [waitingUrl, setWaitingUrl] = useState(null)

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
        body: { type },
      })
      if (data.othersPaying) {
        setWaitingUrl(data.redirectUrl)
        setPaying(false)
      } else window.location.assign(data.redirectUrl)
    } catch (e) {
      setError(e.fields?.type ?? e.message)
      setRefused(e.status === 409)
      setPaying(false)
    }
  }

  const warning = waitingUrl && {
    goOn: () => window.location.assign(waitingUrl),
    stop: () => setWaitingUrl(null),
  }
  return { pay, paying, error, refused, warning }
}
