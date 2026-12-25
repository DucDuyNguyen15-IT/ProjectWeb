import { INPUT } from './ui.jsx'

// Ô nhập luôn có <label> hiển thị phía trên, gắn bằng htmlFor/id.
// error: thông báo hiện ngay dưới ô, gắn bằng aria-describedby + aria-invalid (CLAUDE.md mục Form).

function describe(id, hint, error) {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return { 'aria-describedby': ids || undefined, 'aria-invalid': error ? true : undefined }
}

function Hint({ id, hint, hintClass }) {
  return hint ? (
    <p id={`${id}-hint`} className={`flex items-center gap-2 ${hintClass}`}>
      {hint}
    </p>
  ) : null
}

export function FieldError({ id, error }) {
  return error ? (
    <p id={`${id}-error`} className="font-semibold text-danger">
      {error}
    </p>
  ) : null
}

export function TextField({ id, label, hint, hintClass = 'text-muted', error, className = '', ...input }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input id={id} name={id} type="text" className={INPUT} {...describe(id, hint, error)} {...input} />
      <Hint id={id} hint={hint} hintClass={hintClass} />
      <FieldError id={id} error={error} />
    </div>
  )
}

export function SelectField({ id, label, options, hint, hintClass = 'text-muted', error, className = '', ...select }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select id={id} name={id} className={INPUT} {...describe(id, hint, error)} {...select}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Hint id={id} hint={hint} hintClass={hintClass} />
      <FieldError id={id} error={error} />
    </div>
  )
}

export function CheckField({ id, label, error, ...input }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex min-h-11 items-center gap-2">
        <input
          id={id}
          name={id}
          type="checkbox"
          className="size-5 accent-brand"
          {...describe(id, null, error)}
          {...input}
        />
        {label}
      </label>
      <FieldError id={id} error={error} />
    </div>
  )
}
