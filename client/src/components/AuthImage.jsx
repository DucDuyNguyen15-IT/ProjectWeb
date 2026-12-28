import { useEffect, useRef, useState } from 'react'
import { apiBlob } from '../api/client.js'
import { useAuth } from '../auth/AuthContext.jsx'

/**
 * Ảnh preview cần token (11-files.md): tải bằng fetch kèm Bearer rồi hiện từ blob.
 * Đang tải hoặc lỗi → khung giữ chỗ có chữ, cùng className với ảnh. Ảnh mẫu công khai vẫn dùng <img> thường.
 */
export function AuthImage({ src, alt, className = '', ...rest }) {
  const { token, logout } = useAuth()
  const [state, setState] = useState({ src: null, url: null, failed: false })
  const [near, setNear] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const frame = useRef(null)

  // loading="lazy" không có tác dụng với fetch: chỉ tải khi khung ảnh sắp vào màn hình.
  useEffect(() => {
    if (near) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '400px' })
    io.observe(frame.current)
    return () => io.disconnect()
  }, [near])

  useEffect(() => {
    if (!near) return
    const ac = new AbortController()
    let url = null
    apiBlob(src, { token, signal: ac.signal })
      .then((blob) => {
        url = URL.createObjectURL(blob)
        setState({ src, url, failed: false })
      })
      .catch((e) => {
        if (e.name === 'AbortError') return
        if (e.status === 401 && token) logout({ expired: true })
        setState({ src, url: null, failed: true })
      })
    return () => {
      ac.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [src, token, logout, near, attempt])

  if (state.src === src && state.url) return <img src={state.url} alt={alt} className={className} {...rest} />
  const frameClass = `${className} flex flex-col items-center justify-center bg-sand p-2 text-center text-sm text-muted`
  if (state.src === src && state.failed)
    return (
      <span className={frameClass}>
        Không tải được ảnh
        <button
          type="button"
          aria-label={`Tải lại ${alt}`}
          onClick={() => {
            setState({ src: null, url: null, failed: false })
            setAttempt((n) => n + 1)
          }}
          className="min-h-11 px-2 font-semibold text-brand underline"
        >
          Thử lại
        </button>
      </span>
    )
  return (
    <span ref={frame} role="img" aria-label={alt} className={`${frameClass} bone`}>
      Đang tải ảnh…
    </span>
  )
}
