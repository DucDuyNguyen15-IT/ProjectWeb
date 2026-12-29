import { useState } from 'react'
import { useApi } from '../api/useApi.js'
import { useRequest } from '../auth/AuthContext.jsx'
import photo from '../assets/img/tot-nghiep.jpg'
import PhotoPage from '../components/PhotoPage.jsx'
import { EmptyState, ErrorState, LoadingState } from '../components/DataState.jsx'
import { FieldError, TextField } from '../components/Field.jsx'
import { Done, FormError, formatMoney } from '../components/booking/shared.jsx'
import { ActionButton, CARD, TEXTAREA } from '../components/ui.jsx'
import { useFormErrors } from '../components/useFormErrors.js'

const lines = (text) =>
  text
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
// "2.000.000" hoặc "2 000 000" → "2000000". Nhóm không đủ 3 số ("2.00", "1.5") thì giữ nguyên để báo lỗi.
const plainNumber = (text) =>
  /^\d{1,3}(\.\d{3})+$|^\d{1,3}( \d{3})+$/.test(text.trim()) ? text.replace(/\D/g, '') : text.trim()
const whole = (text, min, max) => /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max

// Giới hạn của PATCH /api/packages/:id (02-catalog.md).
function validate(v) {
  const e = {}
  const name = v.name.trim()
  if (name.length < 2 || name.length > 100) e.name = 'Tên gói từ 2 đến 100 ký tự.'
  const description = v.description.trim()
  if (description.length < 10 || description.length > 600) e.description = 'Mô tả gói từ 10 đến 600 ký tự.'
  if (!whole(plainNumber(v.price), 20000, 10000000))
    e.price = 'Giá từ 20.000đ đến 10.000.000đ, vd. 2000000 hoặc 2.000.000.'
  if (!whole(v.durationMinutes, 30, 600)) e.durationMinutes = 'Thời lượng từ 30 đến 600 phút.'
  if (!whole(v.editedPhotos, 1, 200)) e.editedPhotos = 'Số ảnh chỉnh sửa từ 1 đến 200.'
  const list = lines(v.includes)
  if (list.length < 1 || list.length > 10 || list.some((x) => x.length > 100))
    e.includes = 'Nhập 1 đến 10 dòng, mỗi dòng tối đa 100 ký tự.'
  return e
}

function PackageForm({ pkg, unit, onSaved, onCancel }) {
  const send = useRequest()
  const [values, setValues] = useState({
    name: pkg.name,
    description: pkg.description,
    price: String(pkg.price),
    durationMinutes: String(pkg.durationMinutes),
    editedPhotos: String(pkg.editedPhotos),
    includes: pkg.includes.join('\n'),
  })
  const { errors, formError, submitting, submit } = useFormErrors(values, validate)
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))
  const number = { inputMode: 'numeric', autoComplete: 'off' }

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send(`/api/packages/${encodeURIComponent(pkg.id)}`, {
        method: 'PATCH',
        body: {
          name: values.name.trim(),
          description: values.description.trim(),
          price: Number(plainNumber(values.price)),
          durationMinutes: Number(values.durationMinutes),
          editedPhotos: Number(values.editedPhotos),
          includes: lines(values.includes),
        },
      })
    })
    if (ok) onSaved(answer.package)
  }

  return (
    <form noValidate onSubmit={onSubmit} aria-label={`Sửa ${pkg.name}`} className="flex flex-col gap-4">
      <TextField id="name" label="Tên gói" autoFocus value={values.name} onChange={set('name')} error={errors.name} />
      <div className="grid gap-4 md:grid-cols-3">
        <TextField
          id="price"
          label={`Giá (đồng/${unit})`}
          {...number}
          value={values.price}
          onChange={set('price')}
          error={errors.price}
        />
        <TextField
          id="durationMinutes"
          label="Thời lượng (phút)"
          {...number}
          value={values.durationMinutes}
          onChange={set('durationMinutes')}
          error={errors.durationMinutes}
        />
        <TextField
          id="editedPhotos"
          label="Số ảnh chỉnh sửa"
          {...number}
          value={values.editedPhotos}
          onChange={set('editedPhotos')}
          error={errors.editedPhotos}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="description" className="font-semibold">
          Mô tả buổi chụp (khách đọc trước khi đặt)
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          className={TEXTAREA}
          aria-describedby={errors.description ? 'description-error' : undefined}
          aria-invalid={errors.description ? true : undefined}
          value={values.description}
          onChange={set('description')}
        />
        <FieldError id="description" error={errors.description} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="includes" className="font-semibold">
          Trong gói có (mỗi dòng một mục)
        </label>
        <textarea
          id="includes"
          name="includes"
          rows={4}
          className={TEXTAREA}
          aria-describedby={errors.includes ? 'includes-error' : undefined}
          aria-invalid={errors.includes ? true : undefined}
          value={values.includes}
          onChange={set('includes')}
        />
        <FieldError id="includes" error={errors.includes} />
      </div>
      <FormError>{formError}</FormError>
      <div className="flex flex-wrap gap-3">
        <ActionButton type="submit" variant="primary" busy={submitting}>
          {submitting ? 'Đang lưu…' : 'Lưu gói'}
        </ActionButton>
        <ActionButton onClick={onCancel} disabled={submitting}>
          Bỏ sửa
        </ActionButton>
      </div>
    </form>
  )
}

function PackageView({ pkg, unit, onEdit }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-xl break-words">{pkg.name}</h3>
        <p>
          <strong>
            {formatMoney(pkg.price)}/{unit}
          </strong>{' '}
          · {pkg.durationMinutes} phút · {pkg.editedPhotos} ảnh chỉnh sửa
        </p>
        <p className="break-words whitespace-pre-line">{pkg.description}</p>
        <p className="break-words text-muted">{pkg.includes.join(' · ')}</p>
      </div>
      <ActionButton onClick={onEdit} className="flex-none self-start">
        <span>
          Sửa<span className="sr-only"> {pkg.name}</span>
        </span>
      </ActionButton>
    </div>
  )
}

// /admin/goi: quản lý sửa gói và giá (GET /api/services, PATCH /api/packages/:id). Không thêm hay xóa gói.
export default function AdminGoi() {
  const { data, error, loading, reload, setData } = useApi('/api/services')
  const [editing, setEditing] = useState(null) // id gói đang sửa, mỗi lần một gói
  const [done, setDone] = useState(null)

  function onSaved(next) {
    setData((d) => ({
      services: d.services.map((s) => ({ ...s, packages: s.packages.map((p) => (p.id === next.id ? next : p)) })),
    }))
    setEditing(null)
    setDone(`Đã lưu ${next.name}.`)
  }

  return (
    <PhotoPage title="Gói và giá" eyebrow="Quản lý studio" photo={photo}>
      <p className="text-muted">Giá mới áp dụng cho booking tạo từ bây giờ. Booking đã tạo giữ nguyên.</p>
      <Done>{done}</Done>
      {loading ? (
        <LoadingState shape="card" label="Đang tải gói chụp…" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.services.length === 0 ? (
        <EmptyState>Chưa có gói chụp nào.</EmptyState>
      ) : (
        data.services.map((s) => (
          <section key={s.id} aria-labelledby={s.id} className={`${CARD} flex flex-col gap-2 p-4 md:p-6`}>
            <h2 id={s.id} className="text-2xl">
              {s.name}
            </h2>
            <ul className="divide-y divide-line">
              {s.packages.map((p) => (
                <li key={p.id} className="py-4">
                  {editing === p.id ? (
                    <PackageForm pkg={p} unit={s.priceUnit} onSaved={onSaved} onCancel={() => setEditing(null)} />
                  ) : (
                    <PackageView
                      pkg={p}
                      unit={s.priceUnit}
                      onEdit={() => {
                        setDone(null)
                        setEditing(p.id)
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </PhotoPage>
  )
}
