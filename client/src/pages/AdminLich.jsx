import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api/useApi.js'
import photo from '../assets/img/ky-yeu.jpg'
import PhotoPage from '../components/PhotoPage.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { dayText, formatDate } from '../components/booking/shared.jsx'
import { CARD } from '../components/ui.jsx'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/** API trả giờ bận theo từng người và phòng; một buổi chụp gom lại thành một thẻ. */
function sessionsOf(day) {
  const map = new Map()
  for (const row of day.rows)
    for (const b of row.busy) {
      const key = b.bookingId ?? b.label
      const s = map.get(key) ?? { key, label: b.label, bookingId: b.bookingId, start: b.start, end: b.end, who: [] }
      if (b.start < s.start) s.start = b.start
      if (b.end > s.end) s.end = b.end
      s.who.push({ name: row.resourceName, start: b.start, end: b.end })
      map.set(key, s)
    }
  return [...map.values()].sort((a, b) => a.start.localeCompare(b.start))
}

function Session({ session: s }) {
  const content = (
    <>
      <strong className="whitespace-nowrap">
        {s.start}–{s.end}
      </strong>
      <span className="break-words">{s.label}</span>
      {s.who.map((w) => (
        <span key={w.name + w.start} className="text-sm text-muted">
          {w.name}
          {(w.start !== s.start || w.end !== s.end) && ` ${w.start}–${w.end}`}
        </span>
      ))}
    </>
  )
  const box = 'flex min-h-11 flex-col rounded-lg border-l-4 px-3 py-2'
  return s.bookingId ? (
    <Link
      to={`/admin/booking/${encodeURIComponent(s.bookingId)}`}
      className={`press ${box} border-brand bg-brand-soft hover:bg-sand`}
    >
      {content}
    </Link>
  ) : (
    <div className={`${box} border-line-strong bg-sand-soft`}>{content}</div>
  )
}

function Day({ day, isToday }) {
  const sessions = sessionsOf(day)
  return (
    <section
      aria-label={dayText(day.date)}
      className={`${CARD} flex h-full min-w-0 flex-col gap-3 p-4 xl:p-3 ${isToday ? 'border-2 border-brand' : ''}`}
    >
      <h2 className="flex flex-wrap items-baseline justify-between gap-x-2 text-lg">
        <span className="whitespace-nowrap">{dayText(day.date).replace(/ \d.*$/, '')}</span>
        <span className="whitespace-nowrap text-muted">{formatDate(day.date).slice(0, 5)}</span>
      </h2>
      {isToday && <p className="font-semibold text-brand">Hôm nay</p>}
      {sessions.length === 0 ? (
        <p className="text-muted">Trống</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {sessions.map((s) => (
            <li key={s.key}>
              <Session session={s} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const WEEK_LINK =
  'press inline-flex min-h-11 items-center rounded-full border border-paper/40 bg-ink/60 px-4 font-semibold text-paper hover:border-gold-light focus-visible:outline-gold-light'

// /admin/lich: lịch 7 ngày của nhân viên và phòng (GET /api/schedule/week). Tuần đang xem nằm ở URL (?tu=YYYY-MM-DD).
export default function AdminLich() {
  const [params] = useSearchParams()
  const from = params.get('tu')
  const { data, error, loading, reload } = useApi(`/api/schedule/week${DATE.test(from ?? '') ? `?start=${from}` : ''}`)
  const start = data?.start
  return (
    <PhotoPage
      title="Lịch tuần"
      eyebrow="Quản lý studio"
      photo={photo}
      banner={
        start && (
          <>
            <p className="text-lg">
              {formatDate(start)} – {formatDate(addDays(start, 6))}
            </p>
            <nav aria-label="Chuyển tuần" className="flex flex-wrap gap-2">
              <Link to={`/admin/lich?tu=${addDays(start, -7)}`} className={WEEK_LINK}>
                ← Tuần trước
              </Link>
              <Link to="/admin/lich" className={WEEK_LINK}>
                Tuần này
              </Link>
              <Link to={`/admin/lich?tu=${addDays(start, 7)}`} className={WEEK_LINK}>
                Tuần sau →
              </Link>
            </nav>
          </>
        )
      }
    >
      {loading ? (
        <LoadingState shape="card" label="Đang tải lịch tuần…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <p className="text-muted">
            Chỉ gồm booking đã cọc và lịch bận có sẵn. Booking chờ cọc chưa giữ chỗ nên không hiện ở đây.
          </p>
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
            {data.days.map((d) => (
              <li key={d.date} className="min-w-0">
                <Day day={d} isToday={d.date === data.today} />
              </li>
            ))}
          </ul>
        </>
      )}
    </PhotoPage>
  )
}
