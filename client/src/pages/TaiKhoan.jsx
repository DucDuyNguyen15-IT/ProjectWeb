import { useEffect, useState } from 'react'
import startPhoto from '../assets/img/tot-nghiep.jpg'
import { useAuth, useRequest } from '../auth/AuthContext.jsx'
import { useApi } from '../api/useApi.js'
import { useLive } from '../api/useLive.js'
import { PageShell } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { PhoneForm } from '../components/PhoneForm.jsx'
import { ButtonLink, CARD, CONTAINER } from '../components/ui.jsx'
import { PACKAGE_PHOTOS } from '../components/packagePhotos.js'
import { conversationStep, nextStep, picksPhotos } from '../components/booking/steps.js'
import { Done, dayText } from '../components/booking/shared.jsx'
import { formatDateTime } from '../components/hoi-thoai/admin.jsx'

/** Thẻ có ảnh: ảnh nằm trên ở 360, bên trái từ 768. */
function PhotoCard({ photo, children }) {
  return (
    <article className={`${CARD} flex flex-col overflow-hidden md:flex-row`}>
      {photo && (
        <div className="relative aspect-2/1 md:aspect-auto md:w-1/3 md:flex-none">
          <img src={photo} alt="" width="1200" height="800" className="absolute inset-0 size-full object-cover" />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3 p-4 md:p-6">{children}</div>
    </article>
  )
}

/** Việc của một booking (GET /api/bookings) hoặc của hội thoại (GET /api/conversations/:id). */
const bookingItem = (b) => ({
  key: b.id,
  photo: PACKAGE_PHOTOS[b.package.id],
  title: b.shootType,
  meta: `${dayText(b.date)} · ${b.id}`,
  next: nextStep(b),
})
const conversationItem = (c) => ({
  key: c.id,
  photo: startPhoto,
  title: 'Yêu cầu đặt lịch',
  next: conversationStep(c),
})

function ItemText({ item }) {
  return (
    <>
      <div className="min-w-0">
        <h3 className="text-lg break-words xl:text-xl">{item.title}</h3>
        {item.meta && <p className="text-muted">{item.meta}</p>}
      </div>
      <p>{item.next.text}</p>
    </>
  )
}

const itemLabel = (item) => (
  <span>
    {item.next.label}
    {item.meta && <span className="sr-only"> {item.key}</span>}
  </span>
)

/**
 * Thêm photoCount (GET …/gallery) cho các booking đang chờ chọn ảnh; null khi chưa tải xong.
 * Biết theo ảnh, không theo ngày: "hôm nay" là của server, trình duyệt không biết. Tải lỗi thì để trống, vẫn mời xem ảnh.
 */
function useWithPhotoCount(bookings) {
  const request = useRequest()
  const [counted, setCounted] = useState(null)
  useEffect(() => {
    if (!bookings) return
    const ac = new AbortController()
    const count = (b) =>
      request(`/api/bookings/${encodeURIComponent(b.id)}/gallery`, { signal: ac.signal })
        .then((data) => ({ ...b, photoCount: data.gallery.photos.length }))
        .catch(() => b)
    Promise.all(bookings.map((b) => (picksPhotos(b) ? count(b) : b))).then((list) => {
      if (!ac.signal.aborted) setCounted(list)
    })
    return () => ac.abort()
  }, [bookings, request])
  return counted
}

/** Việc khách phải làm đứng trước, việc chỉ cần chờ studio nằm riêng bên dưới. */
function NextSteps() {
  const bookings = useApi('/api/bookings')
  const counted = useWithPhotoCount(bookings.data?.bookings)
  const list = useApi('/api/conversations')
  const id = list.data?.conversations[0]?.id
  const detail = useApi(id ? `/api/conversations/${id}` : null)

  useLive(() => {
    bookings.refresh()
    detail.refresh()
  })

  const failed = [bookings, list, detail].filter((x) => x.error)
  const loading = bookings.loading || (bookings.data && !counted) || list.loading || detail.loading
  const items = [
    ...(detail.data ? [conversationItem(detail.data.conversation)] : []),
    // Chưa cọc thì lịch chưa được giữ: đứng trước các booking khác.
    ...(counted ?? []).toSorted((a, b) => (b.status === 'Chờ cọc 30%') - (a.status === 'Chờ cọc 30%')).map(bookingItem),
  ].filter((x) => x.next)
  const todo = items.filter((x) => !x.next.waiting)
  const waiting = items.filter((x) => x.next.waiting)

  if (loading)
    return (
      <section aria-labelledby="viec-tiep" className="flex flex-col gap-4">
        <h2 id="viec-tiep" className="text-2xl">
          Việc cần làm
        </h2>
        <LoadingState shape="card" label="Đang tải việc cần làm…" />
      </section>
    )

  return (
    <>
      <section aria-labelledby="viec-tiep" className="flex flex-col gap-4">
        <h2 id="viec-tiep" className="text-2xl">
          Việc cần làm
        </h2>
        {failed.length > 0 && <ErrorState error={failed[0].error} onRetry={() => failed.forEach((x) => x.reload())} />}
        {todo.length > 0 ? (
          <ul className="flex flex-col gap-4">
            {todo.map((x, i) => (
              <li key={x.key}>
                <PhotoCard photo={x.photo}>
                  <ItemText item={x} />
                  <ButtonLink to={x.next.to} variant={i === 0 ? 'primary' : 'outline'} className="mt-auto">
                    {itemLabel(x)}
                  </ButtonLink>
                </PhotoCard>
              </li>
            ))}
          </ul>
        ) : failed.length > 0 ? null : waiting.length > 0 ? (
          <p className="text-muted">Bạn không có việc cần làm.</p>
        ) : (
          <PhotoCard photo={startPhoto}>
            <h3 className="text-lg xl:text-xl">Đặt buổi chụp của bạn</h3>
            <p>Chọn gói và gửi ngày giờ bạn muốn, studio sẽ trả lời bạn.</p>
            <div className="mt-auto flex flex-wrap gap-3">
              <ButtonLink to="/tu-van">Đặt lịch</ButtonLink>
              <ButtonLink to="/" variant="outline">
                Xem gói chụp
              </ButtonLink>
            </div>
          </PhotoCard>
        )}
      </section>
      {waiting.length > 0 && (
        <section aria-labelledby="dang-cho" className="flex flex-col gap-4">
          <h2 id="dang-cho" className="text-2xl">
            Đang chờ studio
          </h2>
          <ul className={`${CARD} divide-y divide-line px-4 md:px-6`}>
            {waiting.map((x) => (
              <li
                key={x.key}
                className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between md:gap-6"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <ItemText item={x} />
                </div>
                <ButtonLink to={x.next.to} variant="outline" className="self-start whitespace-nowrap md:self-center">
                  {itemLabel(x)}
                </ButtonLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/** G7: nhắc lịch của khách (GET /api/reminders), tạo khi cọc 30% thành công. */
function Reminders() {
  const { data, error, loading, reload, refresh } = useApi('/api/reminders')
  useLive(refresh)
  return (
    <section aria-labelledby="nhac-lich" className="flex min-w-0 flex-col gap-4">
      <h2 id="nhac-lich" className="text-2xl">
        Nhắc lịch
      </h2>
      {loading ? (
        <LoadingState shape="card" label="Đang tải nhắc lịch…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.reminders.length === 0 ? (
        <div className={`${CARD} px-4`}>
          <EmptyState>Chưa có nhắc lịch.</EmptyState>
        </div>
      ) : (
        <ul className={`${CARD} divide-y divide-line px-4 md:px-6`}>
          {data.reminders.map((r) => (
            <li key={r.id} className="flex items-start gap-4 py-4">
              {/* Tờ lịch để nhìn nhanh; câu bên cạnh đã có đủ ngày giờ. */}
              <span
                aria-hidden="true"
                className="flex size-16 flex-none flex-col items-center justify-center rounded-lg bg-brand-soft text-brand"
              >
                <span className="font-serif text-2xl">{r.milestone.date.slice(8)}</span>
                <span className="text-sm">Th {Number(r.milestone.date.slice(5, 7))}</span>
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="break-words">{r.text}</p>
                {r.channels.includes('email') && (
                  <p className="text-sm text-muted">
                    E-mail {r.emailStatus.toLowerCase()}
                    {r.emailStatus !== 'Đã hủy' && ` lúc ${formatDateTime(r.sentAt ?? r.sendAt)}`}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Nhắc thêm số điện thoại, chỉ khi khách chưa có số. Tải lỗi thì thôi: việc này không chặn gì, sửa được ở Hồ sơ. */
function AskPhone() {
  const { data, setData } = useApi('/api/auth/profile')
  const [done, setDone] = useState(null)
  if (done) return <Done>{done}</Done>
  if (!data || data.profile.phone) return null
  return (
    <section aria-labelledby="them-so" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="them-so" className="text-xl">
        Thêm số điện thoại
      </h2>
      <PhoneForm
        phone={null}
        onSaved={(profile) => {
          setData({ profile })
          if (profile.phone) setDone(`Đã lưu số ${profile.phone}.`)
        }}
      />
    </section>
  )
}

// /tai-khoan: trang chủ của khách.
export default function TaiKhoan() {
  const { user } = useAuth()
  return (
    <PageShell title="Tài khoản của tôi">
      <div className={`${CONTAINER} flex flex-col gap-8 py-8 md:py-12`}>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl xl:text-5xl">Tài khoản của tôi</h1>
          <p className="break-words text-lg text-muted">Chào {user.name}</p>
        </div>
        <div className="grid gap-8 xl:grid-cols-3 xl:items-start">
          <div className="flex min-w-0 flex-col gap-8 xl:col-span-2">
            <NextSteps />
            <AskPhone />
          </div>
          <Reminders />
        </div>
      </div>
    </PageShell>
  )
}
