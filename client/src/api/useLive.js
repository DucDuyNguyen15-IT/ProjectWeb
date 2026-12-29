import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { refreshSession } from './client.js'

/**
 * Nghe thay đổi qua WebSocket /api/ws (03-conversations.md). onChange(id) khi hội thoại id, hoặc một booking
 * của khách trong hội thoại đó, đổi; onChange(null) khi có thể đã lỡ tin (vừa nối lại): tải lại hết. Trả false khi đang mất kết nối.
 */
export function useLive(onChange) {
  const { session } = useAuth()
  const [online, setOnline] = useState(true)
  const handler = useRef(onChange)
  useEffect(() => {
    handler.current = onChange
  })

  useEffect(() => {
    if (!session) return
    let ws
    let timer
    let failed = 0
    let stopped = false
    function open() {
      ws = new WebSocket(`${window.location.origin.replace(/^http/, 'ws')}/api/ws`)
      ws.onopen = () => ws.send(JSON.stringify({ type: 'auth' }))
      ws.onmessage = (e) => {
        const event = JSON.parse(e.data)
        if (event.type === 'conversation.changed') handler.current(event.conversationId)
        if (event.type !== 'ready') return
        if (failed || event.recent) handler.current(null)
        failed = 0
        setOnline(true)
      }
      ws.onclose = (e) => {
        // Access token hết hạn sau 15 phút: đổi cookie mới rồi nối lại ngay, người dùng không thấy gì.
        if (e.code === 4401 && !failed) return renew()
        setOnline(false)
        timer = setTimeout(e.code === 4401 ? renew : open, Math.min(1000 * 2 ** failed++, 10000))
      }
    }
    async function renew() {
      failed++
      const alive = await refreshSession().catch(() => true) // mất mạng: cứ nối lại, lỗi thì chờ lâu dần
      if (stopped) return
      if (alive) return open()
      // Phiên đã hết: tải lại sẽ nhận 401 và đưa về trang đăng nhập.
      setOnline(false)
      handler.current(null)
    }
    open()
    return () => {
      stopped = true
      clearTimeout(timer)
      ws.onclose = null
      ws.onmessage = null
      ws.close()
    }
  }, [session])

  return online
}
