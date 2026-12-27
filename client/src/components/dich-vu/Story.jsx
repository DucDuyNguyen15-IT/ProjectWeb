import { useEffect, useRef, useState } from 'react'
import posterUrl from '../../assets/3d/hero-poster.webp'

const wantsMotion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Phần đầu trang chủ: cảnh 3D ghim kín màn hình, chữ (children) cuộn bên trên và đưa cảnh qua từng chặng.
 * Bấm vào nhân vật thì tung mũ. Cảnh chỉ để trang trí, mọi thông tin đều nằm trong chữ.
 * Luôn hiện ảnh tĩnh trước; máy bật "giảm chuyển động", không có WebGL, hay tải lỗi thì giữ nguyên ảnh tĩnh.
 * photos: null khi ảnh mẫu còn đang tải (chờ, để không dựng cảnh hai lần).
 */
export default function Story({ photos, children }) {
  const root = useRef(null)
  const canvas = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!photos || !wantsMotion()) return
    let gone = false
    let dispose = null
    import('./heroScene.js')
      .then((m) => (gone ? null : m.createHeroScene(canvas.current, photos, root.current)))
      .then((d) => {
        if (!d) return
        if (gone) return d()
        dispose = d
        setReady(true)
      })
      .catch((e) => console.warn('Không dựng được cảnh 3D, giữ ảnh tĩnh:', e.message))
    return () => {
      gone = true
      dispose?.()
    }
  }, [photos])

  return (
    <div ref={root} className="story bg-ink text-paper">
      <div aria-hidden="true" className="story-stage hero sticky top-0 overflow-hidden">
        <img
          src={posterUrl}
          alt=""
          width="1000"
          height="1000"
          className={`story-poster absolute object-contain transition-opacity duration-500 ${ready ? 'opacity-0' : ''}`}
        />
        <canvas
          ref={canvas}
          className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`}
        />
        <div className="story-shade absolute inset-0" />
      </div>
      <div className="story-text relative">{children}</div>
    </div>
  )
}
