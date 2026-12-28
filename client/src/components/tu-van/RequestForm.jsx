import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useApi } from '../../api/useApi.js'
import { useRequest } from '../../auth/AuthContext.jsx'
import { CheckField, FieldError, TextField } from '../Field.jsx'
import { ActionButton, CARD, SELECT, TEXTAREA } from '../ui.jsx'
import { Done } from '../booking/shared.jsx'
import { FreeTimes } from './FreeTimes.jsx'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { useFormErrors } from '../useFormErrors.js'
import { scrollToId } from '../../utils/scroll.js'
import { money } from './format.js'

const EMPTY = { serviceId: '', packageId: '', preferredDate: '', preferredTime: '', extraIds: [], note: '' }

// Giới hạn của POST /api/conversations/:id/requests (03-conversations.md).
// "Từ hôm nay trở đi" để server kiểm tra: "hôm nay" của mock cố định 2026-10-21, khác ngày thật.
function validate(v) {
  const errors = {}
  if (!v.serviceId) errors.serviceId = 'Chọn gói chụp.'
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
        className={SELECT}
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

/** Form yêu cầu đặt lịch (G3). Dịch vụ, gói, dịch vụ thêm lấy từ 02-catalog.
 *  secondary: khách đang có việc chính khác (trả lời đề xuất), nút gửi chỉ là nút viền. */
export function RequestForm({ conversationId, onSent, secondary = false }) {
  const services = useApi('/api/services')
  const extras = useApi('/api/extras')
  const request = useRequest()
  const [params, setParams] = useSearchParams()
  const goi = params.get('goi') // từ nút "Tư vấn gói này" ở trang chủ
  const asked = services.data?.services.flatMap((s) => s.packages.map((p) => [s.id, p.id])).find(([, id]) => id === goi)
  // serviceId null = khách chưa đụng tới dịch vụ và gói: điền theo gói đã bấm (mã lạ thì để trống).
  const [typed, setValues] = useState({ ...EMPTY, serviceId: null })
  const [askedService = '', askedPackage = ''] = asked ?? []
  const values = typed.serviceId === null ? { ...typed, serviceId: askedService, packageId: askedPackage } : typed
  // Bấm một ngày là đã đụng tới form: giữ luôn gói đang điền sẵn từ ?goi=.
  const picked = { serviceId: values.serviceId, packageId: values.packageId }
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
      // Bỏ ?goi= để tải lại trang không điền sẵn gói vừa gửi.
      if (goi) setParams({}, { replace: true })
    }
  }

  let body
  if (services.loading || extras.loading) body = <LoadingState shape="form" label="Đang tải dịch vụ…" />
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
    body = (
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && (
          <p role="alert" className="font-semibold text-danger">
            {formError}
          </p>
        )}
        {/* Một ô cho cả dịch vụ và gói: giá trị "<serviceId>/<packageId>", chưa chọn gói thì phần sau trống. */}
        <Select
          id="serviceId"
          label="Gói chụp"
          value={values.serviceId && `${values.serviceId}/${values.packageId}`}
          onChange={(e) => {
            const [serviceId, packageId = ''] = e.target.value.split('/')
            setValues((v) => ({ ...v, serviceId, packageId }))
          }}
          error={errors.serviceId ?? errors.packageId}
        >
          <option value="">Chọn gói chụp</option>
          {services.data.services.map((s) => (
            <optgroup key={s.id} label={s.name}>
              {s.packages.map((p) => (
                <option key={p.id} value={`${s.id}/${p.id}`}>
                  {p.name} · {money(p.price)}/{s.priceUnit}
                </option>
              ))}
              <option value={`${s.id}/`}>{s.name}, chưa chọn gói</option>
            </optgroup>
          ))}
        </Select>
        <fieldset className="flex flex-col" aria-describedby={errors.extraIds ? 'extraIds-error' : undefined}>
          <legend className="font-semibold">Dịch vụ thêm (chưa gồm trong giá gói)</legend>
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
        {values.packageId && (
          <FreeTimes
            packageId={values.packageId}
            extraIds={values.extraIds}
            date={values.preferredDate}
            time={values.preferredTime}
            onDate={(preferredDate) => setValues((v) => ({ ...v, ...picked, preferredDate, preferredTime: '' }))}
            onTime={(preferredTime) => setValues((v) => ({ ...v, preferredTime }))}
          />
        )}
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
        <div className="flex flex-col gap-2">
          <label htmlFor="note" className="font-semibold">
            Ghi chú (không bắt buộc)
          </label>
          <textarea
            id="note"
            name="note"
            rows={2}
            className={TEXTAREA}
            aria-describedby={errors.note ? 'note-error' : undefined}
            aria-invalid={errors.note ? true : undefined}
            value={values.note}
            onChange={set('note')}
          />
          <FieldError id="note" error={errors.note} />
        </div>
        <ActionButton type="submit" variant={secondary ? 'outline' : 'primary'} busy={submitting} full>
          {submitting ? 'Đang gửi…' : 'Gửi yêu cầu'}
        </ActionButton>
        <Done>{sent && 'Đã gửi yêu cầu. Studio sẽ trả lời trong chat.'}</Done>
      </form>
    )
  }

  return (
    <section aria-labelledby="yeu-cau" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="yeu-cau" className="scroll-mt-4 text-2xl">
        Yêu cầu đặt lịch
      </h2>
      {body}
    </section>
  )
}
