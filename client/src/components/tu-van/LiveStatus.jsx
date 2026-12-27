/** Chỉ hiện khi mất kết nối trực tiếp; vùng status luôn có sẵn để trình đọc màn hình báo được. */
export function LiveStatus({ online }) {
  return (
    <p role="status" className={online ? 'sr-only' : 'rounded-2xl bg-brand-soft p-3'}>
      {online ? '' : 'Mất kết nối trực tiếp, đang nối lại… Tin mới có thể đến chậm.'}
    </p>
  )
}
