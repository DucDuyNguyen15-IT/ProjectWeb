import { useApi } from '../../api/useApi.js'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { formatDate } from './admin.jsx'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/

const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const clock = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
/** Vị trí của một khoảng giờ trên thanh open–close (phút). Số tính từ dữ liệu nên phải dùng style. */
function place({ start, end }, open, close) {
  const from = Math.max(minutes(start), open)
  const to = Math.min(minutes(end), close)
  const percent = (n) => `${(n / (close - open)) * 100}%`
  return { left: percent(from - open), width: percent(Math.max(to - from, 0)) }
}

/** Các khoảng giờ đang chọn trong form (SlotFields), để vẽ chồng lên lịch bận. Giờ chưa đủ hoặc sai thì bỏ qua. */
function chosenSlots(v) {
  const list = [
    { id: v.shootStaff, start: v.shootStart, end: v.shootEnd },
    { id: v.shootRoom, start: v.shootStart, end: v.shootEnd },
  ]
  if (v.withMakeup) list.push({ id: v.makeupStaff, start: v.makeupStart, end: v.makeupEnd })
  return list.filter((s) => s.id && TIME.test(s.start) && TIME.test(s.end) && s.start < s.end)
}

/** Lịch bận trong ngày của nhân viên và phòng (GET /api/schedule) trong giờ mở cửa: thanh giờ để nhìn, chữ bên dưới để đọc. */
export default function DaySchedule({ values }) {
  const { date } = values
  const { data, error, loading, reload } = useApi(DATE.test(date) ? `/api/schedule?date=${date}` : null)
  const hours = useApi('/api/opening-hours')
  if (!DATE.test(date)) return <p className="text-muted">Chọn ngày để xem lịch bận của nhân viên và phòng.</p>
  if (loading || hours.loading) return <LoadingState shape="lines" label="Đang tải lịch bận…" />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (hours.error) return <ErrorState error={hours.error} onRetry={hours.reload} />
  if (data.rows.length === 0) return <EmptyState>Chưa có nhân viên hay phòng nào trong lịch.</EmptyState>
  const chosen = chosenSlots(values)
  const open = minutes(hours.data.openingHours.open)
  const close = minutes(hours.data.openingHours.close)
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-sand-soft p-4">
      <h3 className="text-lg">Lịch bận ngày {formatDate(data.date)}</h3>
      <p aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-2">
          <span className="h-3 w-6 rounded-sm bg-brand" /> Đã bận
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-6 rounded-sm border-2 border-success" /> Giờ đang chọn
        </span>
      </p>
      <ul className="flex flex-col gap-3">
        {data.rows.map((r) => (
          <li key={r.resourceId} className="flex flex-col gap-1">
            <span className="flex flex-wrap justify-between gap-x-3">
              <strong>{r.resourceName}</strong>
              {r.busy.length === 0 && <span className="text-sm text-success">Rảnh cả ngày</span>}
            </span>
            <span aria-hidden="true" className="relative h-6 overflow-hidden rounded-lg border border-line bg-paper">
              {r.busy.map((b) => (
                <span
                  key={b.start}
                  data-busy={`${b.start}-${b.end}`}
                  className="absolute inset-y-0 bg-brand"
                  style={place(b, open, close)}
                />
              ))}
              {chosen
                .filter((s) => s.id === r.resourceId)
                .map((s) => (
                  <span
                    key={s.start}
                    data-chosen={`${s.start}-${s.end}`}
                    className="absolute inset-y-0 rounded-lg border-4 border-success bg-paper/70"
                    style={place(s, open, close)}
                  />
                ))}
            </span>
            {r.busy.map((b) => (
              <span key={b.start} className="text-sm break-words text-muted">
                Bận {b.start}–{b.end}: {b.label}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <p aria-hidden="true" className="flex justify-between text-sm text-muted">
        {[0, 1, 2, 3].map((i) => (
          <span key={i}>{clock(Math.round(open + ((close - open) * i) / 3))}</span>
        ))}
      </p>
    </div>
  )
}
