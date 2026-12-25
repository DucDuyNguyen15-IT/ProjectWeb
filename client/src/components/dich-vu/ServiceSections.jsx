import kyYeu from '../../assets/img/ky-yeu.jpg'
import totNghiep from '../../assets/img/tot-nghiep.jpg'
import chanDung from '../../assets/img/chan-dung.jpg'
import { useAuth } from '../../auth/AuthContext.jsx'
import { canBook } from '../../auth/roles.js'
import Section from '../Section.jsx'
import { Avatar, ButtonLink, Eyebrow, CARD } from '../ui.jsx'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { useApi } from '../../api/useApi.js'

// Mọi dữ liệu catalog lấy từ docs/api/02-catalog.md (public, không cần token).

// Ảnh trang trí của thẻ dịch vụ. Dịch vụ không có ở đây vẫn hiện, chỉ không có ảnh.
const SERVICE_PHOTOS = { 'svc-ky-yeu': kyYeu, 'svc-tot-nghiep': totNghiep, 'svc-chan-dung': chanDung }

export const formatPrice = (n) => `${n.toLocaleString('vi-VN')}đ`

/** Hiện đúng một trong 3 trạng thái, hoặc children(data) khi có dữ liệu. */
function DataBlock({ state, list, empty, children }) {
  if (state.loading) return <LoadingState />
  if (state.error) return <ErrorState error={state.error} onRetry={state.reload} />
  const items = state.data?.[list] ?? []
  if (items.length === 0) return <EmptyState>{empty}</EmptyState>
  return children(items)
}

/** Dịch vụ và gói: 1 cột ở 360, 2 ở 768, 3 ở 1280. Kèm dịch vụ thêm. */
export function PackageList() {
  const services = useApi('/api/services')
  const extras = useApi('/api/extras')
  const { user } = useAuth()
  return (
    <Section id="goi-chup" title="Gói chụp" intro="Giá tham khảo. Studio báo giá chính xác trong chat.">
      <DataBlock state={services} list="services" empty="Studio chưa có dịch vụ nào.">
        {(items) => (
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {items.map((s) => (
              <li key={s.id} className={`${CARD} flex flex-col overflow-hidden`}>
                {SERVICE_PHOTOS[s.id] && (
                  <img
                    src={SERVICE_PHOTOS[s.id]}
                    alt=""
                    width="1200"
                    height="800"
                    loading="lazy"
                    className="aspect-3/2 h-auto w-full object-cover"
                  />
                )}
                <div className="flex flex-col gap-4 p-4 md:p-6">
                  <Eyebrow>{s.name}</Eyebrow>
                  <p className="text-muted">{s.description}</p>
                  <p>
                    <span className="text-muted">Từ </span>
                    <strong className="text-brand">
                      {formatPrice(s.fromPrice)}/{s.priceUnit}
                    </strong>
                  </p>
                  {s.packages.length === 0 ? (
                    <EmptyState>Dịch vụ này chưa có gói.</EmptyState>
                  ) : (
                    <ul className="flex flex-col gap-4">
                      {s.packages.map((p) => (
                        <li key={p.id} className="flex flex-col gap-2 border-t border-line pt-4">
                          <h3 className="text-lg break-words xl:text-xl">{p.name}</h3>
                          <p>
                            <strong className="text-brand">
                              {formatPrice(p.price)}/{s.priceUnit}
                            </strong>
                            <span className="text-muted">
                              {' '}
                              · {p.durationMinutes} phút · {p.editedPhotos} ảnh chỉnh sửa
                            </span>
                          </p>
                          <ul className="flex list-disc flex-col gap-1 pl-6 text-muted">
                            {p.includes.map((x) => (
                              <li key={x}>{x}</li>
                            ))}
                          </ul>
                          {canBook(user) && (
                            <ButtonLink to={`/tu-van?goi=${p.id}`} variant="outline" className="mt-2 self-start">
                              <span>
                                Đặt gói này<span className="sr-only">: {p.name}</span>
                              </span>
                            </ButtonLink>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </DataBlock>

      <h3 className="text-xl">Dịch vụ thêm</h3>
      <DataBlock state={extras} list="extras" empty="Chưa có dịch vụ thêm.">
        {(items) => (
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((x) => (
              <li key={x.id} className="flex flex-col gap-1 rounded-2xl border border-line bg-paper p-4">
                <p className="font-semibold">
                  {x.name} · <span className="text-brand">{formatPrice(x.price)}</span>
                </p>
                <p className="text-muted">{x.description}</p>
              </li>
            ))}
          </ul>
        )}
      </DataBlock>
    </Section>
  )
}

export function Gallery() {
  const samples = useApi('/api/samples')
  return (
    <Section id="anh-mau" title="Ảnh mẫu" intro="Phong cách ảnh bạn có thể chọn." tone="bg-paper">
      <DataBlock state={samples} list="samples" empty="Chưa có ảnh mẫu.">
        {(items) => (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 xl:gap-6">
            {items.map((g, i) => (
              // Ảnh đầu lớn gấp đôi: cả hàng ở 360, hai cột và hai hàng từ 768.
              <li key={g.id} className={i === 0 ? 'col-span-2 md:row-span-2' : ''}>
                <figure className="flex flex-col gap-2">
                  <img
                    src={g.imageUrl}
                    alt={g.alt}
                    width="1200"
                    height="800"
                    loading="lazy"
                    className="aspect-3/2 h-auto w-full rounded-2xl object-cover"
                  />
                  <figcaption className="text-sm text-muted">{g.title}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}
      </DataBlock>
    </Section>
  )
}

// Nội dung giới thiệu của trang (không phải dữ liệu luồng chính). Không hứa giữ lịch trước khi cọc.
const STEPS = [
  { title: 'Tư vấn trong chat', text: 'Hỏi gói, giá và giờ trống ngay trên web. Studio trả lời trong giờ làm việc.' },
  {
    title: 'Chốt lịch và cọc 30%',
    text: 'Studio kiểm tra thợ và phòng rồi đề xuất giờ. Lịch chỉ được giữ khi bạn cọc 30% thành công.',
  },
  { title: 'Chụp ảnh', text: 'Có mặt sớm 10 phút để makeup. Thợ chụp hướng dẫn tạo dáng suốt buổi.' },
  { title: 'Chọn và nhận ảnh', text: 'Chọn ảnh cần chỉnh trong tài khoản, thanh toán 70% còn lại và nhận file.' },
]

export function Process() {
  return (
    <Section id="quy-trinh" title="Quy trình" intro="Bốn bước từ lúc hỏi đến lúc nhận ảnh.">
      <ol className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-4 md:p-6">
            <span
              aria-hidden="true"
              className="inline-flex size-10 items-center justify-center rounded-full border border-gold font-serif text-xl text-brand"
            >
              {i + 1}
            </span>
            <h3 className="text-lg xl:text-xl">{s.title}</h3>
            <p className="text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function Reviews() {
  const reviews = useApi('/api/reviews')
  return (
    <Section id="danh-gia" title="Khách nói gì" tone="bg-sand-soft">
      <DataBlock state={reviews} list="reviews" empty="Chưa có đánh giá nào.">
        {(items) => (
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {items.map((r) => (
              <li key={r.id}>
                <figure className={`${CARD} flex h-full flex-col gap-4 p-4 md:p-6`}>
                  <p className="font-semibold text-brand">{r.rating}/5 sao</p>
                  <blockquote className="font-serif text-lg">“{r.text}”</blockquote>
                  <figcaption className="mt-auto flex items-center gap-3">
                    <Avatar>{r.authorName.charAt(0)}</Avatar>
                    <strong>{r.authorName}</strong>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}
      </DataBlock>
    </Section>
  )
}
