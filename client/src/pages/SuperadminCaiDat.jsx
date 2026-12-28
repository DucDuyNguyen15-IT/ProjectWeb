import { useState } from 'react'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import photo from '../assets/img/ky-yeu-tron-ngay.jpg'
import PhotoPage from '../components/PhotoPage.jsx'
import { ErrorState, LoadingState } from '../components/DataState.jsx'
import { TextField } from '../components/Field.jsx'
import { useFormErrors } from '../components/useFormErrors.js'
import { ActionButton, CARD } from '../components/ui.jsx'
import { Done, FormError } from '../components/booking/shared.jsx'
import { formatDateTime } from '../components/hoi-thoai/admin.jsx'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

// Giới hạn của PUT /api/settings (10-admin.md). Khóa lỗi có dấu chấm như API.
function validate(v) {
  const e = {}
  if (!TIME.test(v.open) || v.open < '05:00') e['openingHours.open'] = 'Giờ mở cửa từ 05:00.'
  if (!TIME.test(v.close) || v.close > '23:00') e['openingHours.close'] = 'Giờ đóng cửa tới 23:00.'
  else if (!e['openingHours.open'] && minutes(v.close) - minutes(v.open) < 240)
    e['openingHours.close'] = 'Giờ đóng cửa phải sau giờ mở cửa ít nhất 4 giờ.'
  const h = Number(v.hours)
  if (v.hours === '' || !Number.isInteger(h) || h < 1 || h > 168)
    e.reminderHoursBefore = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.'
  return e
}

function SettingsForm({ settings, onSubmitting, onSaved }) {
  const send = useRequest()
  const [values, setValues] = useState({
    open: settings.openingHours.open,
    close: settings.openingHours.close,
    hours: String(settings.reminderHoursBefore),
  })
  const { errors, formError, submitting, submit } = useFormErrors(values, validate)
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))

  async function onSubmit(e) {
    e.preventDefault()
    onSubmitting()
    let answer
    const ok = await submit(async () => {
      answer = await send('/api/settings', {
        method: 'PUT',
        body: { openingHours: { open: values.open, close: values.close }, reminderHoursBefore: Number(values.hours) },
      })
    })
    if (ok) onSaved(answer.settings)
  }

  return (
    <form noValidate onSubmit={onSubmit} className={`${CARD} flex w-full max-w-xl flex-col gap-4 p-4 md:p-6`}>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="pb-2 text-xl font-semibold">Giờ mở cửa</legend>
        <TextField
          id="openingHours.open"
          label="Mở cửa"
          type="time"
          value={values.open}
          onChange={set('open')}
          error={errors['openingHours.open']}
        />
        <TextField
          id="openingHours.close"
          label="Đóng cửa"
          type="time"
          value={values.close}
          onChange={set('close')}
          error={errors['openingHours.close']}
        />
        <p className="text-muted md:col-span-2">
          Ở bản thử nghiệm, giờ mở cửa mới được lưu nhưng kiểm tra lịch vẫn dùng 08:00–20:00.
        </p>
      </fieldset>
      <TextField
        id="reminderHoursBefore"
        label="Gửi nhắc lịch trước buổi chụp (giờ)"
        type="number"
        inputMode="numeric"
        min="1"
        max="168"
        hint="1–168 giờ. Áp dụng cho nhắc lịch tạo sau khi lưu."
        value={values.hours}
        onChange={set('hours')}
        error={errors.reminderHoursBefore}
      />
      <FormError>{formError}</FormError>
      <ActionButton type="submit" variant="primary" busy={submitting} className="self-start">
        {submitting ? 'Đang lưu…' : 'Lưu cài đặt'}
      </ActionButton>
    </form>
  )
}

// G11: superadmin xem và đổi cài đặt hệ thống (GET/PUT /api/settings).
export default function SuperadminCaiDat() {
  const { data, error, loading, reload, setData } = useApi('/api/settings')
  const [done, setDone] = useState(null)

  function onSaved(settings) {
    setData({ settings })
    setDone('Đã lưu cài đặt.')
  }

  return (
    <PhotoPage eyebrow="Superadmin" photo={photo} title="Cài đặt hệ thống">
      {loading ? (
        <LoadingState shape="form" label="Đang tải cài đặt…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <p className="text-muted">
            Cập nhật lần cuối: {data.settings.updatedAt ? formatDateTime(data.settings.updatedAt) : 'chưa đổi lần nào'}
          </p>
          <Done>{done}</Done>
          <SettingsForm settings={data.settings} onSubmitting={() => setDone(null)} onSaved={onSaved} />
        </>
      )}
    </PhotoPage>
  )
}
