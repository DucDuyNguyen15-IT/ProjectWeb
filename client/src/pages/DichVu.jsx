import { useMemo } from 'react'
import { PageShell } from '../components/layout.jsx'
import Hero from '../components/dich-vu/Hero.jsx'
import Story from '../components/dich-vu/Story.jsx'
import {
  CallToAction,
  Gallery,
  KindsBand,
  PackageList,
  Process,
  Reviews,
} from '../components/dich-vu/ServiceSections.jsx'
import { useApi } from '../api/useApi.js'
import { scrollToId } from '../utils/scroll.js'

// G1: trang chủ. Gói, dịch vụ thêm, ảnh mẫu, đánh giá đều từ 02-catalog.md.
// Ảnh mẫu dùng ở ba chỗ (khung ảnh 3D, bìa gói, lưới ảnh) nên tải một lần ở đây.
export default function DichVu() {
  const samples = useApi('/api/samples')
  const { data, loading } = samples
  const photos = useMemo(() => (loading ? null : (data?.samples ?? []).map((s) => s.imageUrl)), [data, loading])
  return (
    <PageShell title="Dịch vụ">
      <Story photos={photos}>
        <Hero onSeePackages={() => scrollToId('goi-chup')} />
        <Process />
      </Story>
      <KindsBand />
      <PackageList samples={data?.samples ?? []} />
      <Gallery samples={samples} />
      <Reviews />
      <CallToAction />
    </PageShell>
  )
}
