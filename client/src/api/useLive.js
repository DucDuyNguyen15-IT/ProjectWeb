import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'

/**
 * Nghe hội thoại đổi qua WebSocket /api/ws (03-conversations.md). onChange(id) khi một hội thoại đổi;
 * onChange(null) khi có thể đã lỡ tin (vừa nối lại): tải lại hết. Trả false khi đang mất kết nối.
 */
export function useLive(onChange) {
  const { token } = useAuth()
  const [online, setOnline] = useState(true)
  const handler = useRef(onChange)
  useEffect(() => {
    handler.current = onChange
  })

  useEffect(() => {
    if (!token) return
    let ws
    let timer
    let failed = 0
    function open() {
      ws = new WebSocket(`${window.location.origin.replace(/^http/, 'ws')}/api/ws`)
      ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token }))
      ws.onmessage = (e) => {
        const event = JSON.parse(e.data)
        if (event.type === 'conversation.changed') handler.current(event.conversationId)
        if (event.type !== 'ready') return
        if (failed || event.recent) handler.current(null)
        failed = 0
        setOnline(true)
      }
      ws.onclose = (e) => {
        setOnline(false)
        // Phiên hết hạn: tải lại sẽ nhận 401 và đưa về trang đăng nhập, không nối lại nữa.
        if (e.code === 4401) return handler.current(null)
        timer = setTimeout(open, Math.min(1000 * 2 ** failed++, 10000))
      }
    }
    open()
    return () => {
      clearTimeout(timer)
      ws.onclose = null
      ws.onmessage = null
      ws.close()
    }
  }, [token])

  return online
}
