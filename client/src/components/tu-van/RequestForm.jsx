import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useApi } from '../../api/useApi.js'
import { useRequest } from '../../auth/AuthContext.jsx'
import { CheckField, FieldError, TextField } from '../Field.jsx'
import { ActionButton, CARD, INPUT, INVALID } from '../ui.jsx'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { useFormErrors } from '../useFormErrors.js'
import { scrollToId } from '../../utils/scroll.js'
import { money } from './format.js'

const EMPTY = { serviceId: '', packageId: '', preferredDate: '', preferredTime: '', extraIds: [], note: '' }

// Giới hạn của POST /api/conversations/:id/requests (03-conversations.md).
// "Từ hôm nay trở đi" để server kiểm tra: "hôm nay" của mock cố định 2026-10-21, khác ngày thật.
function validate(v) {
  const errors = {}
  if (!v.serviceId) errors.serviceId = 'Chọn dịch vụ.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.preferredDate)) errors.preferredDate = 'Chọn ngày chụp.'
  if (!/^\d{2}:\d{2}$/.test(v.preferredTime)) errors.preferredTime = 'Chọn giờ chụp.'
  else if (v.preferredTime < '08:00' || v.preferredTime > '20:00')
    errors.preferredTime = 'Giờ phải trong giờ mở cửa 08:00–20:00.'
  if (v.note.length > 500) errors.note = 'Ghi chú tối đa 500 ký tự.'
  return errors
}

function Select({ id, label, error, children, ...select }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select
        id={id}
        name={id}
        className={INPUT}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        {...select}
      >
        {children}
      </select>
      <FieldError id={id} error={error} />
    </div>
  )
}

/** Form yêu cầu đặt lịch (G3). Dịch vụ, gói, dịch vụ thêm lấy từ 02-catalog. */
export function RequestForm({ conversationId, onSent }) {
  const services = useApi('/api/services')
  const extras = useApi('/api/extras')
  const request = useRequest()
  const [params] = useSearchParams()
  const goi = params.get('goi') // từ nút "Tư vấn gói này" ở trang chủ
  const asked = services.data?.services.flatMap((s) => s.packages.map((p) => [s.id, p.id])).find(([, id]) => id === goi)
  // serviceId null = khách chưa đụng tới dịch vụ và gói: điền theo gói đã bấm (mã lạ thì để trống).
  const [typed, setValues] = useState({ ...EMPTY, serviceId: null })
  const [askedService = '', askedPackage = ''] = asked ?? []
  const values = typed.serviceId === null ? { ...typed, serviceId: askedService, packageId: askedPackage } : typed
  const ready = Boolean(asked && extras.data)
  useEffect(() => {
    if (ready) scrollToId('yeu-cau')
  }, [ready])
  const [sent, setSent] = useState(false)
  const { errors, formError, submitting, submit } = useFormErrors(values, validate)

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  const toggleExtra = (id) => (e) =>
    setValues((v) => ({ ...v, extraIds: e.target.checked ? [...v.extraIds, id] : v.extraIds.filter((x) => x !== id) }))

  async function onSubmit(e) {
    e.preventDefault()
    setSent(false)
    const ok = await submit(async () => {
      const data = await request(`/api/conversations/${conversationId}/requests`, {
        method: 'POST',
        body: {
          serviceId: values.serviceId,
          packageId: values.packageId || null,
          preferredDate: values.preferredDate,
          preferredTime: values.preferredTime,
          extraIds: values.extraIds,
          note: values.note.trim() || null,
        },
      })
      onSent(data.message)
    })
    if (ok) {
      setValues(EMPTY)
      setSent(true)
    }
  }

  let body
  if (services.loading || extras.loading) body = <LoadingState label="Đang tải dịch vụ…" />
  else if (services.error || extras.error)
    body = (
      <ErrorState
        error={services.error ?? extras.error}
        onRetry={() => {
          if (services.error) services.reload()
          if (extras.error) extras.reload()
        }}
      />
    )
  else if (services.data.services.length === 0) body = <EmptyState>Studio chưa có dịch vụ nào để đặt lịch.</EmptyState>
  else {
    const service = services.data.services.find((s) => s.id === values.serviceId)
    body = (
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 font-semibold text-danger">
            {formError}
          </p>
        )}
        {sent && (
          <p
            role="status"
            className="rounded-xl border border-success/30 bg-success-soft p-3 font-semibold text-success"
          >
            Đã gửi yêu cầu. Studio sẽ kiểm tra lịch và gửi đề xuất trong chat.
          </p>
        )}
        <Select
          id="serviceId"
          label="Dịch vụ"
          value={values.serviceId}
          onChange={(e) => setValues((v) => ({ ...v, serviceId: e.target.value, packageId: '' }))}
          error={errors.serviceId}
        >
          <option value="">Chọn dịch vụ</option>
          {services.data.services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select
          id="packageId"
          label="Gói (không bắt buộc)"
          value={values.packageId}
          onChange={(e) => setValues((v) => ({ ...v, serviceId: values.serviceId, packageId: e.target.value }))}
          error={errors.packageId}
        >
          <option value="">Chưa chọn gói</option>
          {service?.packages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {money(p.price)}/{service.priceUnit}
            </option>
          ))}
        </Select>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            id="preferredDate"
            label="Ngày muốn chụp"
            type="date"
            value={values.preferredDate}
            onChange={set('preferredDate')}
            error={errors.preferredDate}
          />
          <TextField
            id="preferredTime"
            label="Giờ muốn chụp"
            type="time"
            min="08:00"
            max="20:00"
            value={values.preferredTime}
            onChange={set('preferredTime')}
            error={errors.preferredTime}
          />
        </div>
        <fieldset
          className="flex flex-col gap-1 rounded-2xl border border-line bg-sand-soft p-4"
          aria-describedby={errors.extraIds ? 'extraIds-error' : undefined}
        >
          <legend className="float-left font-semibold">Dịch vụ thêm (tính riêng, chưa gồm trong giá gói)</legend>
          {extras.data.extras.length === 0 ? (
            <p className="text-muted">Hiện không có dịch vụ thêm.</p>
          ) : (
            extras.data.extras.map((x) => (
              <CheckField
                key={x.id}
                id={`extra-${x.id}`}
                label={`${x.name} · ${money(x.price)}`}
                checked={values.extraIds.includes(x.id)}
                onChange={toggleExtra(x.id)}
              />
            ))
          )}
          <FieldError id="extraIds" error={errors.extraIds} />
        </fieldset>
        <div className="flex flex-col gap-2">
          <label htmlFor="note" className="font-semibold">
            Ghi chú (không bắt buộc)
          </label>
          <textarea
            id="note"
            name="note"
            rows={3}
            className={`w-full rounded-2xl border border-line-strong bg-paper px-4 py-3 text-ink ${INVALID}`}
            aria-describedby={errors.note ? 'note-error' : undefined}
            aria-invalid={errors.note ? true : undefined}
            value={values.note}
            onChange={set('note')}
          />
          <FieldError id="note" error={errors.note} />
        </div>
        <ActionButton type="submit" variant="primary" busy={submitting} full>
          {submitting ? 'Đang gửi…' : 'Gửi yêu cầu đặt lịch'}
        </ActionButton>
      </form>
    )
  }

  return (
    <section aria-labelledby="yeu-cau" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="yeu-cau" className="scroll-mt-4 border-b border-line pb-3 text-2xl">
        Gửi yêu cầu đặt lịch
      </h2>
      {body}
    </section>
  )
}
