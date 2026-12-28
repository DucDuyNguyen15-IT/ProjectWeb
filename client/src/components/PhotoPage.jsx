import { PageShell } from './layout.jsx'
import { CONTAINER, Eyebrow } from './ui.jsx'

/**
 * Màn có banner ảnh tràn ngang: tiêu đề nằm trên ảnh, dưới lớp phủ tối để chữ sáng đạt tương phản 4.5:1.
 * photo chưa có (đang tải) thì chỉ hiện nền tối.
 * heading: thay chữ của <h1> khi cần thêm avatar; back: link quay lại; banner: nội dung thêm trong banner.
 */
export default function PhotoPage({ title, heading = title, eyebrow, photo, back, banner, children }) {
  return (
    <PageShell title={title}>
      <section className="relative bg-ink text-paper">
        {photo && (
          <img src={photo} alt="" width="1200" height="800" className="absolute inset-0 size-full object-cover" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-ink/85 xl:bg-transparent xl:bg-linear-to-r xl:from-ink xl:via-ink/80 xl:to-ink/70"
        />
        <div className={`${CONTAINER} relative flex flex-col gap-3 py-6 md:gap-4 md:py-8`}>
          {back}
          {eyebrow && <Eyebrow tone="light">{eyebrow}</Eyebrow>}
          <h1 className="font-serif text-4xl break-words md:text-5xl">{heading}</h1>
          {banner}
        </div>
      </section>
      <div className={`${CONTAINER} flex flex-col gap-6 py-6 md:py-8`}>{children}</div>
    </PageShell>
  )
}
