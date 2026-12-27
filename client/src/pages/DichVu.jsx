import { useMemo } from 'react'
import { SiteHeader, PageShell } from '../components/layout.jsx'
import Hero from '../components/dich-vu/Hero.jsx'
import { CallToAction, Gallery, PackageList, Process, Reviews } from '../components/dich-vu/ServiceSections.jsx'
import { useApi } from '../api/useApi.js'
import { scrollToId } from '../utils/scroll.js'

// G1: trang chủ. Gói, dịch vụ thêm, ảnh mẫu, đánh giá đều từ 02-catalog.md.
// Ảnh mẫu dùng ở ba chỗ (khung ảnh 3D, bìa gói, lưới ảnh) nên tải một lần ở đây.
export default function DichVu() {
  const samples = useApi('/api/samples')
  const { data, loading } = samples
  const photos = useMemo(() => (loading ? null : (data?.samples ?? []).map((s) => s.imageUrl)), [data, loading])
  return (
    <PageShell
      title="Dịch vụ"
      header={
        <div className="bg-ink">
          <SiteHeader dark />
        </div>
      }
    >
      <Hero photos={photos} onSeePackages={() => scrollToId('goi-chup')} />
      <PackageList samples={data?.samples ?? []} />
      <Gallery samples={samples} />
      <Process />
      <Reviews />
      <CallToAction />
    </PageShell>
  )
}
