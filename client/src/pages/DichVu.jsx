import { SiteHeader, PageShell } from '../components/layout.jsx'
import Hero from '../components/dich-vu/Hero.jsx'
import { Gallery, PackageList, Process, Reviews } from '../components/dich-vu/ServiceSections.jsx'
import { scrollToId } from '../utils/scroll.js'

// G1: trang chủ. Gói, dịch vụ thêm, ảnh mẫu, đánh giá đều từ 02-catalog.md.
export default function DichVu() {
  return (
    <PageShell
      title="Dịch vụ"
      header={
        <div className="absolute inset-x-0 top-0 z-10">
          <SiteHeader dark />
        </div>
      }
    >
      <Hero onSeePackages={() => scrollToId('goi-chup')} />
      <PackageList />
      <Gallery />
      <Process />
      <Reviews />
    </PageShell>
  )
}
