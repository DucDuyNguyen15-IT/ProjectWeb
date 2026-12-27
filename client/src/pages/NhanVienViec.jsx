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

const whenText = (job) =>
  job.start ? `${job.start}–${job.end}, ${dayText(job.date)}` : `Hạn xong ${dayText(job.date)}`

/** Khi nào, ở đâu, của booking nào + form đổi trạng thái (PATCH /api/jobs/:id). wide: hai cột từ 768. */
function JobDetails({ job, onSaved, wide = false }) {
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
    <div className={`flex flex-col gap-4 ${wide ? 'md:grid md:grid-cols-2 md:gap-6' : ''}`}>
      <div className="flex flex-col gap-2">
        <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
          <dt className="text-sm text-muted">Khi nào</dt>
          <dd className="col-span-2 font-semibold">{whenText(job)}</dd>
          <dt className="text-sm text-muted">Ở đâu</dt>
          <dd className="col-span-2">{job.place}</dd>
          <dt className="text-sm text-muted">Booking</dt>
          <dd className="col-span-2 break-words">
            <span className="whitespace-nowrap font-semibold">{job.bookingId}</span> · {job.packageName} · khách{' '}
            {job.customer.name}
          </dd>
        </dl>
        {job.bookingStatus === 'Đã đặt lịch' && (
          <Link
            to={`/nhan-vien/booking/${encodeURIComponent(job.bookingId)}`}
            className="inline-flex min-h-11 items-center self-start font-semibold text-brand underline underline-offset-4"
          >
            Ảnh preview của {job.bookingId}
          </Link>
        )}
      </div>
      {cancelled ? (
        <p className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-danger">
          Booking {job.bookingId} đã hủy nên không cập nhật việc này được nữa.
        </p>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3 rounded-xl border border-line bg-paper p-4">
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
            <p role="status" className="font-semibold text-success">
              Đã lưu: {job.status}.
            </p>
          )}
        </form>
      )}
    </div>
  )
}

function JobChips({ job }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <StatusChip>{job.status}</StatusChip>
      {job.bookingStatus === 'Đã hủy' && <StatusChip>Đã hủy</StatusChip>}
    </span>
  )
}

/** Việc cần làm: dạng lịch trình trong ngày, ưu tiên hiện giờ trước. */
function JobCard({ job, onSaved }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-line bg-sand-soft/60 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <span
          aria-hidden="true"
          className="whitespace-nowrap rounded-full border border-line bg-paper px-3 py-1 text-sm font-semibold text-brand"
        >
          {job.start ? `${job.start}–${job.end}` : dayText(job.date)}
        </span>
        <JobChips job={job} />
      </div>
      <h3 className="break-words text-xl">{job.title}</h3>
      <JobDetails job={job} onSaved={onSaved} wide />
    </article>
  )
}

/** Việc đã xong hoặc đã hủy: chỉ hiện tóm tắt, mở ra để xem lại hoặc đổi trạng thái. */
function ClosedJob({ job, onSaved }) {
  return (
    <details className="rounded-2xl border border-line bg-sand-soft/60">
      <summary className="cursor-pointer rounded-2xl p-4 hover:bg-sand-soft">
        <span className="inline-flex max-w-11/12 flex-col gap-1 pl-1 align-top">
          <JobChips job={job} />
          <span className="break-words font-semibold">{job.title}</span>
          <span className="text-sm text-muted">{whenText(job)}</span>
        </span>
      </summary>
      <article aria-label={job.title} className="flex flex-col gap-3 border-t border-line bg-paper p-4">
        <JobDetails job={job} onSaved={onSaved} />
      </article>
    </details>
  )
}

// G8: việc được giao cho nhân viên đang đăng nhập (GET /api/jobs).
export default function NhanVienViec() {
  const { data, error, loading, reload, setData } = useApi('/api/jobs')

  // Việc vừa đổi trạng thái giữ nguyên chỗ (để thấy dòng "Đã lưu"), lần mở sau mới sang mục kia.
  const [kept, setKept] = useState({}) // id → đang nằm ở mục Đã kết thúc hay không
  const isClosed = (j) => kept[j.id] ?? (j.status === 'Đã xong' || j.bookingStatus === 'Đã hủy')
  const openJobs = data?.jobs.filter((j) => !isClosed(j)) ?? []
  const closedJobs = data?.jobs.filter(isClosed) ?? []

  function onSaved(job) {
    setKept((k) => ({ ...k, [job.id]: closedJobs.some((j) => j.id === job.id) }))
    setData({ jobs: data.jobs.map((j) => (j.id === job.id ? job : j)) })
  }

  return (
    <SimplePage title="Việc của tôi" intro="Lịch làm việc được giao: khi nào, ở đâu, làm gì." art="camera">
      {loading ? (
        <LoadingState label="Đang tải việc…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.jobs.length === 0 ? (
        <EmptyState art="camera">Bạn chưa có việc nào. Việc xuất hiện khi khách cọc 30%.</EmptyState>
      ) : (
        <div className="grid gap-6 xl:grid-cols-3 xl:items-start">
          <section aria-labelledby="can-lam" className={`${CARD} flex flex-col gap-6 p-4 md:p-6 xl:col-span-2 xl:p-8`}>
            <h2 id="can-lam" className="border-b border-line pb-3 text-2xl">
              Cần làm
            </h2>
            {openJobs.length === 0 ? (
              <EmptyState art="bouquet">Bạn đã xong hết việc được giao.</EmptyState>
            ) : (
              <ul className="flex flex-col gap-4">
                {openJobs.map((j) => (
                  <li key={j.id}>
                    <JobCard job={j} onSaved={onSaved} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          {closedJobs.length > 0 && (
            <section aria-labelledby="da-ket-thuc" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
              <h2 id="da-ket-thuc" className="border-b border-line pb-3 text-2xl">
                Đã kết thúc
              </h2>
              <ul className="flex flex-col gap-3">
                {closedJobs.map((j) => (
                  <li key={j.id}>
                    <ClosedJob job={j} onSaved={onSaved} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </SimplePage>
  )
}
