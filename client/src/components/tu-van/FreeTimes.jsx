import { useState } from 'react'
import { useApi } from '../../api/useApi.js'
import { ErrorState, LoadingState } from '../DataState.jsx'

const DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const dayName = (date) => DAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()]
const dayMonth = (date) => `${date.slice(8)}/${date.slice(5, 7)}`
const nextDay = (date) => new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)

const PARTS = [
  ['Sáng', (t) => t < '12:00'],
  ['Chiều', (t) => t >= '12:00' && t < '17:00'],
  ['Tối', (t) => t >= '17:00'],
]

const choice = (on) =>
  `press min-h-11 rounded-2xl border px-3 py-1 disabled:cursor-not-allowed disabled:border-line disabled:text-muted ${
    on ? 'border-brand bg-brand text-on-brand' : 'border-line-strong bg-paper enabled:hover:border-brand'
  }`

/**
 * Giờ studio còn trống cho gói đang chọn (GET /api/availability), 7 ngày một lần.
 * Chỉ giúp điền nhanh hai ô ngày và giờ của form: khách vẫn gõ được giờ khác.
 */
export function FreeTimes({ packageId, extraIds, date, time, onDate, onTime }) {
  const [froms, setFroms] = useState([null]) // ngày đầu của các trang đã mở; null = hôm nay, do server quyết định
  const query = new URLSearchParams({ packageId, extraIds: extraIds.join(',') })
  if (froms.at(-1)) query.set('from', froms.at(-1))
  const { data, error, loading, reload } = useApi(`/api/availability?${query}`)
  const day = data?.days.find((d) => d.date === date)

  return (
    <section aria-labelledby="gio-trong" className="flex flex-col gap-3 rounded-2xl bg-cream p-4">
      <h3 id="gio-trong" className="text-lg">
        Giờ studio còn trống
      </h3>
      {loading ? (
        <LoadingState shape="lines" label="Đang tìm giờ trống…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-2 md:grid-cols-4 xl:grid-cols-3">
            {data.days.map((d) => (
              <li key={d.date}>
                <button
                  type="button"
                  aria-pressed={d.date === date}
                  disabled={d.starts.length === 0}
                  onClick={() => onDate(d.date)}
                  className={`${choice(d.date === date)} flex w-full flex-col items-center`}
                >
                  <span className="font-semibold whitespace-nowrap">
                    {dayName(d.date)} {dayMonth(d.date)}
                  </span>
                  <span className="text-sm">{d.starts.length ? 'Còn trống' : 'Hết giờ'}</span>
                </button>
              </li>
            ))}
          </ul>
          {day &&
            PARTS.map(([label, inPart]) => {
              const starts = day.starts.filter(inPart)
              return (
                <div key={label} className="flex flex-col gap-1">
                  <p className="font-semibold">{label}</p>
                  {starts.length === 0 ? (
                    <p className="text-muted">Hết giờ trống</p>
                  ) : (
                    <ul className="flex flex-wrap gap-2">
                      {starts.map((t) => (
                        <li key={t}>
                          <button
                            type="button"
                            aria-pressed={t === time}
                            onClick={() => onTime(t)}
                            className={choice(t === time)}
                          >
                            {t}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          <div className="flex flex-wrap gap-x-4">
            {froms.length > 1 && (
              <button
                type="button"
                onClick={() => setFroms((f) => f.slice(0, -1))}
                className="min-h-11 text-brand underline underline-offset-4"
              >
                ← 7 ngày trước
              </button>
            )}
            <button
              type="button"
              onClick={() => setFroms((f) => [...f, nextDay(data.days.at(-1).date)])}
              className="min-h-11 text-brand underline underline-offset-4"
            >
              7 ngày sau →
            </button>
          </div>
          <p className="text-sm text-muted">Lịch chỉ được giữ sau khi bạn cọc 30% thành công.</p>
        </>
      )}
    </section>
  )
}
