import { useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import { SimplePage } from '../components/layout.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { SelectField } from '../components/Field.jsx'
import { ActionButton, CARD } from '../components/ui.jsx'
import { StatusChip, dayText } from '../components/booking/shared.jsx'

const JOB_STATUSES = ['Chưa bắt đầu', 'Đang làm', 'Đã xong']

/** Một việc: khi nào, ở đâu, làm gì + form đổi trạng thái (PATCH /api/jobs/:id). */
function JobCard({ job, onSaved }) {
  const request = useRequest()
  const [status, setStatus] = useState(job.status)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)
  const cancelled = job.bookingStatus === 'Đã hủy'
  const fieldId = `status-${job.id}`

  async function onSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const data = await request(`/api/jobs/${encodeURIComponent(job.id)}`, { method: 'PATCH', body: { status } })
      onSaved(data.job)
      setSaved(true)
    } catch (err) {
      setError(err.fields?.status ?? err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className={`${CARD} flex h-full flex-col gap-3 p-4 md:p-6`}>
      <p className="flex flex-wrap items-center gap-2">
        <StatusChip>{job.status}</StatusChip>
        {cancelled && <StatusChip>Đã hủy</StatusChip>}
      </p>
      <h2 className="break-words text-xl">{job.title}</h2>
      <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
        <dt className="text-muted">Khi nào</dt>
        <dd className="col-span-2">
          {job.start ? `${job.start}–${job.end}, ${dayText(job.date)}` : `Hạn xong ${dayText(job.date)}`}
        </dd>
        <dt className="text-muted">Ở đâu</dt>
        <dd className="col-span-2">{job.place}</dd>
        <dt className="text-muted">Booking</dt>
        <dd className="col-span-2 break-words">
          {job.bookingId} · {job.packageName} · khách {job.customer.name}
        </dd>
      </dl>
      {cancelled ? (
        <p>Booking {job.bookingId} đã hủy nên không cập nhật việc này được nữa.</p>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
          <SelectField
            id={fieldId}
            label="Trạng thái"
            options={JOB_STATUSES}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setSaved(false)
            }}
            error={error ?? undefined}
          />
          <ActionButton type="submit" busy={saving} className="self-start">
            {saving ? 'Đang lưu…' : 'Lưu trạng thái'}
          </ActionButton>
          {saved && (
            <p role="status" className="text-success">
              Đã lưu: {job.status}.
            </p>
          )}
        </form>
      )}
      {job.bookingStatus === 'Đã đặt lịch' && (
        <Link
          to={`/nhan-vien/booking/${encodeURIComponent(job.bookingId)}`}
          className="mt-auto inline-flex min-h-11 items-center self-start font-semibold text-brand underline underline-offset-4"
        >
          Ảnh preview của {job.bookingId}
        </Link>
      )}
    </article>
  )
}

// G8: việc được giao cho nhân viên đang đăng nhập (GET /api/jobs).
export default function NhanVienViec() {
  const { data, error, loading, reload, setData } = useApi('/api/jobs')

  // Việc vừa bấm "Đã xong" giữ nguyên chỗ, lần mở sau mới xuống cuối.
  const [justSaved, setJustSaved] = useState([])
  const last = (j) => j.status === 'Đã xong' && !justSaved.includes(j.id)

  function onSaved(job) {
    setJustSaved((ids) => ids.concat(job.id))
    setData({ jobs: data.jobs.map((j) => (j.id === job.id ? job : j)) })
  }

  return (
    <SimplePage title="Việc của tôi">
      <p>Lịch làm việc được giao, việc chưa xong đứng trước: khi nào, ở đâu, làm gì.</p>
      {loading ? (
        <LoadingState shape="cards3" label="Đang tải việc…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.jobs.length === 0 ? (
        <EmptyState>Bạn chưa có việc nào. Việc xuất hiện khi khách cọc 30%.</EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.jobs
            .toSorted((x, y) => last(x) - last(y))
            .map((j) => (
              <li key={j.id}>
                <JobCard job={j} onSaved={onSaved} />
              </li>
            ))}
        </ul>
      )}
    </SimplePage>
  )
}
