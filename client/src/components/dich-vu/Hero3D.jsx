import { useEffect, useRef, useState } from 'react'
import posterUrl from '../../assets/3d/hero-poster.webp'
import { ActionButton } from '../ui.jsx'

const wantsMotion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Khung 3D của trang chủ. Luôn hiện ảnh tĩnh trước; cảnh 3D tải sau rồi hiện đè lên.
 * Máy bật "giảm chuyển động", không có WebGL, hay tải lỗi: giữ nguyên ảnh tĩnh.
 * photos: null khi ảnh mẫu còn đang tải (chờ, để không dựng cảnh hai lần).
 */
export default function Hero3D({ photos }) {
  const canvas = useRef(null)
  const scene = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!photos || !wantsMotion()) return
    let gone = false
    import('./heroScene.js')
      .then((m) => (gone ? null : m.createHeroScene(canvas.current, photos)))
      .then((s) => {
        if (!s) return
        if (gone) return s.dispose()
        scene.current = s
        setReady(true)
      })
      .catch((e) => console.warn('Không dựng được cảnh 3D, giữ ảnh tĩnh:', e.message))
    return () => {
      gone = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [photos])

  return (
    <div className="hero-stage relative">
      <img
        src={posterUrl}
        alt=""
        width="1000"
        height="1000"
        className={`absolute inset-0 size-full object-contain transition-opacity duration-500 ${ready ? 'opacity-0' : ''}`}
      />
      {/* Khung vẽ rộng hơn khung ảnh tĩnh để ảnh bay ra ngoài mà không bị cắt ở mép. */}
      <div aria-hidden="true" className="hero-canvas pointer-events-none absolute">
        <canvas ref={canvas} className={`size-full transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`} />
      </div>
      {ready && (
        <ActionButton variant="dark" onClick={() => scene.current?.toss()} className="hero-toss absolute">
          Tung mũ
        </ActionButton>
      )}
    </div>
  )
}
