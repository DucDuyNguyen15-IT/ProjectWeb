import Section from '../Section.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { Avatar, ButtonLink, CARD, CONTAINER } from '../ui.jsx'
import { Check } from '../Icons.jsx'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { useApi } from '../../api/useApi.js'

// Mọi dữ liệu catalog lấy từ docs/api/02-catalog.md (public, không cần token).

export const formatPrice = (n) => `${n.toLocaleString('vi-VN')}đ`

/** Hiện đúng một trong 3 trạng thái, hoặc children(data) khi có dữ liệu. */
function DataBlock({ state, list, empty, children }) {
  if (state.loading) return <LoadingState />
  if (state.error) return <ErrorState error={state.error} onRetry={state.reload} />
  const items = state.data?.[list] ?? []
  if (items.length === 0) return <EmptyState>{empty}</EmptyState>
  return children(items)
}

/** Dịch vụ và gói: 1 cột ở 360, 2 ở 768, 3 ở 1280. Bìa thẻ là ảnh mẫu đầu tiên của dịch vụ đó. Kèm dịch vụ thêm. */
export function PackageList({ samples }) {
  const services = useApi('/api/services')
  const extras = useApi('/api/extras')
  const { user } = useAuth()
  const canAsk = !user || user.role === 'customer' // khách vãng lai đăng nhập xong vẫn về đúng gói
  return (
    <Section id="goi-chup" title="Gói chụp" intro="Giá tham khảo. Studio báo giá chính xác trong chat.">
      <DataBlock state={services} list="services" empty="Studio chưa có dịch vụ nào.">
        {(items) => (
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {items.map((s) => {
              const cover = samples.find((x) => x.serviceId === s.id)
              return (
                <li
                  key={s.id}
                  className={`${CARD} reveal zoom flex flex-col overflow-hidden md:last:odd:col-span-2 xl:last:odd:col-span-1`}
                >
                  <div className="overflow-hidden">
                    {/* Ảnh này có mô tả đầy đủ ở mục Ảnh mẫu, ở đây chỉ trang trí. */}
                    {cover ? (
                      <img src={cover.imageUrl} alt="" className="aspect-3/2 w-full object-cover" />
                    ) : (
                      <div className="aspect-3/2 bg-sand" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-4 md:p-6">
                    <h3 className="text-2xl">{s.name}</h3>
                    <p className="text-muted">{s.description}</p>
                    {s.packages.length === 0 ? (
                      <EmptyState>Dịch vụ này chưa có gói.</EmptyState>
                    ) : (
                      <ul className="mt-3 flex flex-col gap-6">
                        {s.packages.map((p) => (
                          <li key={p.id} className="flex flex-col gap-2 border-t border-line pt-6">
                            <h4 className="font-serif text-lg font-semibold break-words">{p.name}</h4>
                            <p>
                              <strong className="text-2xl text-brand">{formatPrice(p.price)}</strong>
                              <span className="text-muted">/{s.priceUnit}</span>
                            </p>
                            <p className="text-muted">
                              {p.durationMinutes} phút · {p.editedPhotos} ảnh chỉnh sửa
                            </p>
                            <ul className="flex flex-col gap-1">
                              {p.includes.map((x) => (
                                <li key={x} className="flex gap-2">
                                  <Check className="text-brand" />
                                  {x}
                                </li>
                              ))}
                            </ul>
                            {canAsk && (
                              <ButtonLink
                                to={`/tu-van?goi=${encodeURIComponent(p.id)}`}
                                variant="outline"
                                className="mt-2 md:self-start"
                              >
                                <span>
                                  Tư vấn gói này<span className="sr-only">: {p.name}</span>
                                </span>
                              </ButtonLink>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </DataBlock>

      <h3 className="text-2xl">Dịch vụ thêm</h3>
      <DataBlock state={extras} list="extras" empty="Chưa có dịch vụ thêm.">
        {(items) => (
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((x) => (
              <li key={x.id} className="flex flex-col gap-1 rounded-2xl border border-line bg-paper p-4 md:p-6">
                <p className="flex justify-between gap-4 text-lg font-semibold">
                  {x.name}
                  <span className="whitespace-nowrap text-brand">{formatPrice(x.price)}</span>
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

/** Lưới ảnh mẫu: ảnh đầu lớn gấp đôi, các ảnh sau xếp quanh nó. */
export function Gallery({ samples }) {
  return (
    <Section id="anh-mau" title="Ảnh mẫu" intro="Hình minh họa các kiểu buổi chụp của studio." tone="bg-paper">
      <DataBlock state={samples} list="samples" empty="Chưa có ảnh mẫu.">
        {(items) => (
          <ul className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-4">
            {items.map((g) => (
              <li key={g.id} className="reveal md:first:col-span-2 xl:first:row-span-2">
                <figure className="zoom relative h-full overflow-hidden rounded-2xl">
                  <img src={g.imageUrl} alt={g.alt} className="aspect-3/2 size-full object-cover" />
                  <figcaption className="absolute inset-x-3 bottom-3 rounded-xl bg-ink/80 px-3 py-2 font-semibold text-paper">
                    {g.title}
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
    <section id="quy-trinh" aria-labelledby="quy-trinh-title" className="scroll-mt-4 bg-ink py-12 text-paper xl:py-16">
      <div className={`${CONTAINER} flex flex-col gap-8`}>
        <div className="flex flex-col gap-2">
          <h2 id="quy-trinh-title" className="text-3xl xl:text-5xl">
            Quy trình
          </h2>
          <p className="text-sand">Bốn bước từ lúc hỏi đến lúc nhận ảnh.</p>
        </div>
        <ol className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="reveal flex flex-col gap-3 border-t border-gold pt-4">
              <span aria-hidden="true" className="font-serif text-5xl text-gold-light italic">
                {i + 1}
              </span>
              <h3 className="text-xl">{s.title}</h3>
              <p className="text-sand">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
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
              <li key={r.id} className="reveal md:last:odd:col-span-2 xl:last:odd:col-span-1">
                <figure className={`${CARD} flex h-full flex-col gap-4 p-4 md:p-6`}>
                  <p className="flex items-center gap-2 font-semibold text-brand">
                    <span aria-hidden="true" className="text-xl text-gold">
                      {'★'.repeat(r.rating)}
                    </span>
                    {r.rating}/5 sao
                  </p>
                  <blockquote className="font-serif text-xl">“{r.text}”</blockquote>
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

/** Lời mời cuối trang; chỉ hiện với người có thể đặt lịch. */
export function CallToAction() {
  const { user } = useAuth()
  if (user && user.role !== 'customer') return null
  return (
    <section aria-labelledby="moi-title" className={`${CONTAINER} py-12 xl:py-16`}>
      <div className="reveal hero flex flex-col items-center gap-6 rounded-2xl px-4 py-12 text-center text-paper md:px-12 xl:py-16">
        <h2 id="moi-title" className="max-w-2xl text-3xl text-balance xl:text-5xl">
          Kể cho studio nghe về ngày ra trường của bạn
        </h2>
        <p className="max-w-xl text-lg text-sand">Hỏi gói, giá và giờ trống ngay trên web.</p>
        <ButtonLink to="/tu-van" variant="cream">
          Bắt đầu tư vấn
        </ButtonLink>
      </div>
    </section>
  )
}
