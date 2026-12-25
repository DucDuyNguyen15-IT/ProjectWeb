import { useEffect, useState } from 'react'
import { apiBlob } from '../api/client.js'
import { useAuth } from '../auth/AuthContext.jsx'

/**
 * Ảnh preview cần token (11-files.md): tải bằng fetch kèm Bearer rồi hiện từ blob.
 * Đang tải hoặc lỗi → khung giữ chỗ có chữ, cùng className với ảnh. Ảnh mẫu công khai vẫn dùng <img> thường.
 */
export function AuthImage({ src, alt, className = '', ...rest }) {
  const { token, logout } = useAuth()
  const [state, setState] = useState({ src: null, url: null, failed: false })

  useEffect(() => {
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
  }, [src, token, logout])

  if (state.src === src && state.url) return <img src={state.url} alt={alt} className={className} {...rest} />
  const failed = state.src === src && state.failed
  return (
    <span
      role="img"
      aria-label={alt}
      className={`${className} flex items-center justify-center bg-sand p-2 text-center text-sm text-muted`}
    >
      {failed ? 'Không tải được ảnh' : 'Đang tải ảnh…'}
    </span>
  )
}
