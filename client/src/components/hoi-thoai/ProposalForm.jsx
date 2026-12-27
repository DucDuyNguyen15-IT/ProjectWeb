import { useState } from 'react'
import { useApi } from '../../api/useApi.js'
import { useRequest } from '../../auth/AuthContext.jsx'
import { CheckField, TextField } from '../Field.jsx'
import { useFormErrors } from '../useFormErrors.js'
import { ActionButton, CARD } from '../ui.jsx'
import { EmptyState, ErrorState, LoadingState } from '../DataState.jsx'
import { OptionField, formatDate, slotText } from './admin.jsx'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

// Giới hạn của POST /api/schedule/check và POST …/proposals (04, 03). Khóa lỗi viết có dấu chấm như API.
// "Từ hôm nay trở đi" để server kiểm tra: hôm nay của mock là 2026-10-21, khác ngày thật.
export function validateSlot(v) {
  const e = {}
  if (!DATE.test(v.date)) e.date = 'Chọn ngày chụp.'
  const time = (key, value, label) => {
    if (!value) e[key] = `Nhập ${label}.`
    else if (!TIME.test(value) || value < '08:00' || value > '20:00') e[key] = 'Giờ phải trong giờ mở cửa 08:00–20:00.'
  }
  if (v.withMakeup) {
    time('makeup.start', v.makeupStart, 'giờ bắt đầu makeup')
    time('makeup.end', v.makeupEnd, 'giờ kết thúc makeup')
    if (!e['makeup.start'] && !e['makeup.end'] && v.makeupEnd <= v.makeupStart)
      e['makeup.end'] = 'Giờ kết thúc phải sau giờ bắt đầu.'
    else if (!e['makeup.end'] && TIME.test(v.shootStart) && v.makeupEnd > v.shootStart)
      e['makeup.end'] = 'Makeup phải xong trước giờ chụp.'
    if (!v.makeupStaff) e['makeup.staffId'] = 'Chọn thợ makeup.'
  }
  time('shoot.start', v.shootStart, 'giờ bắt đầu chụp')
  time('shoot.end', v.shootEnd, 'giờ kết thúc chụp')
  if (!e['shoot.start'] && !e['shoot.end'] && v.shootEnd <= v.shootStart)
    e['shoot.end'] = 'Giờ kết thúc phải sau giờ bắt đầu.'
  if (!v.shootStaff) e['shoot.staffId'] = 'Chọn nhân viên chụp.'
  if (!v.shootRoom) e['shoot.roomId'] = 'Chọn phòng.'
  return e
}

export function slotBody(v) {
  return {
    date: v.date,
    makeup: v.withMakeup ? { start: v.makeupStart, end: v.makeupEnd, staffId: v.makeupStaff } : null,
    shoot: { start: v.shootStart, end: v.shootEnd, staffId: v.shootStaff, roomId: v.shootRoom },
  }
}

/** Giá trị đầu của form lấy từ yêu cầu đặt lịch mới nhất của khách (nếu có). */
function initialValues(request) {
  const d = request?.requestDetails
  return {
    date: d?.preferredDate ?? '',
    withMakeup: d ? d.extraIds.includes('ex-makeup') : true,
    makeupStart: d?.extraIds.includes('ex-makeup') ? d.preferredTime : '',
    makeupEnd: '',
    makeupStaff: '',
    shootStart: d && !d.extraIds.includes('ex-makeup') ? d.preferredTime : '',
    shootEnd: '',
    shootStaff: '',
    shootRoom: '',
  }
}

/** Lịch bận của nhân viên và phòng trong ngày đang chọn (GET /api/schedule). */
export function DaySchedule({ date }) {
  const { data, error, loading, reload } = useApi(DATE.test(date) ? `/api/schedule?date=${date}` : null)
  if (!DATE.test(date)) return <p className="text-muted">Chọn ngày để xem lịch bận của nhân viên và phòng.</p>
  if (loading) return <LoadingState label="Đang tải lịch bận…" />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (data.rows.length === 0) return <EmptyState>Chưa có nhân viên hay phòng nào trong lịch.</EmptyState>
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-sand-soft p-4">
      <table className="w-full text-left">
        <caption className="pb-2 text-left font-serif text-lg font-semibold">
          Lịch bận ngày <span className="whitespace-nowrap">{formatDate(data.date)}</span>
        </caption>
        <thead>
          <tr className="border-b border-line text-sm text-muted">
            <th scope="col" className="py-2 pr-4 font-semibold">
              Nhân viên / phòng
            </th>
            <th scope="col" className="py-2 font-semibold">
              Lịch đã có
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.rows.map((r) => (
            <tr key={r.resourceId} className="align-top hover:bg-paper/70">
              <th scope="row" className="py-2 pr-4 font-semibold text-ink">
                {r.resourceName}
              </th>
              <td className="py-2">
                {r.busy.length === 0 ? (
                  <span className="text-muted">Rảnh cả ngày</span>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {r.busy.map((b) => (
                      <li key={b.start}>
                        Bận{' '}
                        <span className="whitespace-nowrap font-semibold">
                          {b.start}–{b.end}
                        </span>
                        : {b.label}
                      </li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const toOptions = (list) => list.map((x) => ({ value: x.id, label: x.name }))

/** Các ô giờ makeup + giờ chụp, nhân viên, phòng (dùng ở G5 đề xuất và G10 đổi giờ booking). */
export function SlotFields({ values, set, errors, staff, rooms }) {
  return (
    <>
      <CheckField
        id="withMakeup"
        label="Có makeup trước khi chụp"
        checked={values.withMakeup}
        onChange={(e) => set('withMakeup', e.target.checked)}
      />
      {values.withMakeup && (
        <fieldset className="rounded-2xl border border-line bg-sand-soft p-4">
          <legend className="float-left pb-3 font-serif text-lg font-semibold text-ink">Makeup</legend>
          <div className="clear-both grid gap-4 md:grid-cols-3">
            <TextField
              id="makeup.start"
              label="Bắt đầu"
              type="time"
              value={values.makeupStart}
              onChange={(e) => set('makeupStart', e.target.value)}
              error={errors['makeup.start']}
            />
            <TextField
              id="makeup.end"
              label="Kết thúc"
              type="time"
              value={values.makeupEnd}
              onChange={(e) => set('makeupEnd', e.target.value)}
              error={errors['makeup.end']}
            />
            <OptionField
              id="makeup.staffId"
              label="Thợ makeup"
              options={toOptions(staff.filter((s) => s.skill === 'makeup'))}
              value={values.makeupStaff}
              onChange={(e) => set('makeupStaff', e.target.value)}
              error={errors['makeup.staffId']}
            />
          </div>
        </fieldset>
      )}

      <fieldset className="rounded-2xl border border-line bg-sand-soft p-4">
        <legend className="float-left pb-3 font-serif text-lg font-semibold text-ink">Buổi chụp</legend>
        <div className="clear-both grid gap-4 md:grid-cols-2">
          <TextField
            id="shoot.start"
            label="Bắt đầu"
            type="time"
            value={values.shootStart}
            onChange={(e) => set('shootStart', e.target.value)}
            error={errors['shoot.start']}
          />
          <TextField
            id="shoot.end"
            label="Kết thúc"
            type="time"
            value={values.shootEnd}
            onChange={(e) => set('shootEnd', e.target.value)}
            error={errors['shoot.end']}
          />
          <OptionField
            id="shoot.staffId"
            label="Nhân viên chụp"
            options={toOptions(staff.filter((s) => s.skill === 'photo'))}
            value={values.shootStaff}
            onChange={(e) => set('shootStaff', e.target.value)}
            error={errors['shoot.staffId']}
          />
          <OptionField
            id="shoot.roomId"
            label="Phòng"
            options={toOptions(rooms)}
            value={values.shootRoom}
            onChange={(e) => set('shootRoom', e.target.value)}
            error={errors['shoot.roomId']}
          />
        </div>
      </fieldset>
    </>
  )
}

/** Kết quả POST /api/schedule/check bằng chữ: còn trống / bị trùng, lý do, giờ gợi ý. */
export function CheckResult({ check, onUse }) {
  if (!check) return null
  return (
    <div
      role="status"
      className={`flex flex-col gap-3 rounded-2xl border p-4 ${
        check.available ? 'border-success/30 bg-success-soft' : 'border-danger/30 bg-danger-soft'
      }`}
    >
      <p className="font-semibold">
        {check.available ? 'Còn trống' : 'Bị trùng lịch'}: {check.summary}
      </p>
      {check.clashes.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-6">
          {check.clashes.map((c) => (
            <li key={`${c.resourceId}-${c.busyStart}`}>{c.reason}</li>
          ))}
        </ul>
      )}
      {check.suggestions.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-semibold">Giờ trống gợi ý</p>
          <ul className="flex flex-col gap-2">
            {check.suggestions.map((s) => (
              <li
                key={`${s.shoot.start}-${s.shoot.staffId}-${s.shoot.roomId}`}
                className="flex flex-col gap-2 rounded-xl border border-line bg-paper p-3 md:flex-row md:items-center md:justify-between"
              >
                <span>
                  <strong>{s.label}:</strong> {slotText(s)}
                </span>
                <ActionButton onClick={() => onUse(s)} className="flex-none">
                  Dùng giờ này
                </ActionButton>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Giá trị form từ một lịch có sẵn (gợi ý của API hoặc giờ hiện tại của booking). */
export function slotValues(s) {
  return {
    date: s.date,
    withMakeup: Boolean(s.makeup),
    makeupStart: s.makeup?.start ?? '',
    makeupEnd: s.makeup?.end ?? '',
    makeupStaff: s.makeup?.staffId ?? '',
    shootStart: s.shoot.start,
    shootEnd: s.shoot.end,
    shootStaff: s.shoot.staffId,
    shootRoom: s.shoot.roomId,
  }
}

/**
 * G5: kiểm tra trùng (POST /api/schedule/check) rồi gửi đề xuất (POST …/proposals).
 * onProposed({proposal, message}) cập nhật màn theo câu trả lời của API.
 */
export default function ProposalForm({ conversationId, latestRequest, onProposed }) {
  const send = useRequest()
  const resources = useApi('/api/resources')
  const [values, setValues] = useState(() => initialValues(latestRequest))
  const [check, setCheck] = useState(null)
  const { errors, formError, submitting, submit } = useFormErrors(values, validateSlot)

  function set(key, value) {
    setValues((v) => ({ ...v, [key]: value }))
    setCheck(null) // kết quả kiểm tra cũ không còn đúng khi đổi giờ
  }

  function applySuggestion(s) {
    setValues((v) => ({ ...v, ...slotValues(s) }))
    setCheck(null)
  }

  function runCheck() {
    submit(async () => {
      const result = await send('/api/schedule/check', { method: 'POST', body: slotBody(values) })
      setCheck(result)
    })
  }

  async function onSubmit(e) {
    e.preventDefault()
    let answer
    const ok = await submit(async () => {
      answer = await send(`/api/conversations/${encodeURIComponent(conversationId)}/proposals`, {
        method: 'POST',
        body: slotBody(values),
      })
    })
    if (ok) {
      setCheck(null)
      onProposed(answer)
    }
  }

  const staff = resources.data?.staff ?? []
  return (
    <section aria-labelledby="de-xuat" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="de-xuat" className="border-b border-line pb-3 text-2xl">
        Đề xuất lịch
      </h2>
      {resources.loading ? (
        <LoadingState label="Đang tải nhân viên và phòng…" />
      ) : resources.error ? (
        <ErrorState error={resources.error} onRetry={resources.reload} />
      ) : staff.length === 0 && resources.data.rooms.length === 0 ? (
        <EmptyState>Chưa có nhân viên hay phòng nào để xếp lịch.</EmptyState>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {formError && (
            <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 font-semibold text-danger">
              {formError}
            </p>
          )}
          <TextField
            id="date"
            label="Ngày chụp"
            type="date"
            value={values.date}
            onChange={(e) => set('date', e.target.value)}
            error={errors.date}
          />

          <SlotFields values={values} set={set} errors={errors} staff={staff} rooms={resources.data.rooms} />
          <CheckResult check={check} onUse={applySuggestion} />

          <div className="flex flex-wrap gap-3">
            <ActionButton onClick={runCheck} disabled={submitting}>
              Kiểm tra trùng
            </ActionButton>
            <ActionButton type="submit" variant="primary" busy={submitting}>
              {submitting ? 'Đang gửi…' : 'Gửi đề xuất cho khách'}
            </ActionButton>
          </div>
        </form>
      )}
      <DaySchedule date={values.date} />
    </section>
  )
}
