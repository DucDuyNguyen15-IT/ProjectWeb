import { CARD } from '../ui.jsx'
import { bookingSteps } from './steps.js'

/** Khách đang ở bước nào của booking: một câu nói việc cần làm, nút của bước đó (children), rồi 5 bước. */
export function BookingSteps({ booking, gallery, children }) {
  const { steps, current, hint } = bookingSteps(booking, gallery)
  return (
    <section aria-labelledby="tien-trinh" className={`${CARD} flex flex-col gap-4 p-4 md:p-6`}>
      <h2 id="tien-trinh" className="text-2xl">
        {current < 0 ? 'Đã xong cả 5 bước' : `Bước ${current + 1}/5: ${steps[current].label}`}
      </h2>
      <p>{hint}</p>
      {children}
      <ol className="grid grid-cols-5 gap-1 md:gap-3">
        {steps.map((s, i) => (
          <li
            key={s.label}
            aria-current={i === current ? 'step' : undefined}
            className="flex flex-col items-center gap-2 text-center md:items-start md:text-left"
          >
            <span
              aria-hidden="true"
              className={`inline-flex size-8 flex-none items-center justify-center rounded-full border text-sm font-semibold ${
                s.done
                  ? 'pop border-success bg-success text-on-brand'
                  : i === current
                    ? 'border-brand bg-brand text-on-brand'
                    : 'border-line-strong text-muted'
              }`}
            >
              {s.done ? '✓' : i + 1}
            </span>
            <span className="flex flex-col">
              <span className={`text-sm md:text-base ${i === current ? 'font-semibold' : ''}`}>{s.label}</span>
              <span className="text-sm text-muted">
                {s.done ? 'Đã xong' : i === current ? 'Đang làm' : i < current ? 'Chưa làm' : 'Chưa tới'}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
