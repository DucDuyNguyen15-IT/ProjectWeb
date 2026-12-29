import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useApi } from '../../api/useApi.js'
import { useRequest } from '../../auth/AuthContext.jsx'
import { CheckField, FieldError } from '../Field.jsx'
import { ActionButton, CARD, SELECT, TEXTAREA } from '../ui.jsx'
import { Done } from '../booking/shared.jsx'
import { Estimate } from './Estimate.jsx'
import { FreeTimes } from './FreeTimes.jsx'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { useFormErrors } from '../useFormErrors.js'
import { scrollToId } from '../../utils/scroll.js'
import { money } from './format.js'

const EMPTY = { serviceId: '', packageId: '', preferredDate: '', preferredTime: '', extraIds: [], note: '' }

// Giới hạn của POST /api/conversations/:id/requests (03-conversations.md).
// Ngày và giờ chỉ chọn được từ danh sách giờ trống của server (FreeTimes), nên ở đây chỉ kiểm tra đã chọn chưa.
function validate(v) {
  const errors = {}
  if (!v.packageId) errors.packageId = 'Chọn gói chụp.'
  if (!v.preferredDate) errors.preferredDate = 'Chọn ngày chụp.'
  else if (!v.preferredTime) errors.preferredTime = 'Chọn giờ chụp.'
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
 *  secondary: khách đang có việc chính khác (trả lời đề xuất), nút gửi chỉ là nút viền.
 *  waiting: studio chưa trả lời yêu cầu; hết chờ thì câu "Đã gửi" không còn đúng. */
export function RequestForm({ conversationId, onSent, secondary = false, waiting }) {
  const services = useApi('/api/services')
  const extras = useApi('/api/extras')
  const request = useRequest()
  const [params, setParams] = useSearchParams()
  const goi = params.get('goi') // từ nút "Đặt gói này" ở trang chủ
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
  // Đổi gói hay dịch vụ thêm thì giờ trống đổi theo: bỏ giờ đã chọn, giữ ngày.
  const toggleExtra = (id) => (e) =>
    setValues((v) => ({
      ...v,
      extraIds: e.target.checked ? [...v.extraIds, id] : v.extraIds.filter((x) => x !== id),
      preferredTime: '',
    }))

  async function onSubmit(e) {
    e.preventDefault()
    setSent(false)
    const ok = await submit(async () => {
      const data = await request(`/api/conversations/${conversationId}/requests`, {
        method: 'POST',
        body: {
          serviceId: values.serviceId,
          packageId: values.packageId,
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
    const service = services.data.services.find((s) => s.id === values.serviceId)
    const pkg = service?.packages.find((p) => p.id === values.packageId)
    const chosen = extras.data.extras.filter((x) => values.extraIds.includes(x.id))
    body = (
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && (
          <p role="alert" className="font-semibold text-danger">
            {formError}
          </p>
        )}
        {/* Một ô cho cả dịch vụ và gói: giá trị "<serviceId>/<packageId>". */}
        <Select
          id="serviceId"
          label="Gói chụp"
          value={values.serviceId && `${values.serviceId}/${values.packageId}`}
          onChange={(e) => {
            const [serviceId, packageId = ''] = e.target.value.split('/')
            setValues((v) => ({ ...v, serviceId, packageId, preferredTime: '' }))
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
            </optgroup>
          ))}
        </Select>
        {pkg && <p className="break-words whitespace-pre-line text-muted">{pkg.description}</p>}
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
        {pkg ? (
          <FreeTimes
            packageId={pkg.id}
            shootMinutes={pkg.durationMinutes}
            makeupMinutes={chosen.reduce((sum, x) => sum + x.durationMinutes, 0)}
            extraIds={values.extraIds}
            date={values.preferredDate}
            time={values.preferredTime}
            error={errors.preferredDate ?? errors.preferredTime}
            onDate={(preferredDate) => setValues((v) => ({ ...v, ...picked, preferredDate, preferredTime: '' }))}
            onTime={(preferredTime) => setValues((v) => ({ ...v, preferredTime }))}
          />
        ) : (
          <p className="text-muted">Chọn gói chụp để xem giờ studio còn trống.</p>
        )}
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
        {pkg && <Estimate pkg={pkg} priceUnit={service.priceUnit} extras={chosen} />}
        <ActionButton type="submit" variant={secondary ? 'outline' : 'primary'} busy={submitting} full>
          {submitting ? 'Đang gửi…' : 'Gửi yêu cầu'}
        </ActionButton>
        <Done>{sent && waiting && 'Đã gửi yêu cầu. Studio xác nhận xong thì bạn đặt cọc ngay trong chat.'}</Done>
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
