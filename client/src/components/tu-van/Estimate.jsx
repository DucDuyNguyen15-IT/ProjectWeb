import { money } from './format.js'

/** Tạm tính trước khi gửi yêu cầu, để khách biết sẽ trả gì và trả khi nào.
 *  Chỉ để xem: giá và cọc thật do server tính lúc tạo booking (R3), theo cùng cách (30% giá gói, làm tròn tới đồng). */
export function Estimate({ pkg, priceUnit, extras }) {
  if (priceUnit === 'người')
    return (
      <p className="rounded-2xl bg-cream p-4">
        Giá <strong>{money(pkg.price)} mỗi người</strong>. Studio tính tổng tiền và cọc 30% theo số người khi xác nhận.
      </p>
    )
  const extraTotal = extras.reduce((sum, x) => sum + x.price, 0)
  const rows = [['Giá gói', money(pkg.price)], ...extras.map((x) => [`${x.name}, trả tại studio`, money(x.price)])]
  return (
    <section aria-labelledby="tam-tinh" className="flex flex-col gap-3 rounded-2xl bg-cream p-4">
      <h3 id="tam-tinh" className="text-lg">
        Tạm tính
      </h3>
      <dl className="flex flex-col gap-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-muted">{label}</dt>
            <dd className="whitespace-nowrap">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold">
          <dt>Tổng cộng</dt>
          <dd className="whitespace-nowrap">{money(pkg.price + extraTotal)}</dd>
        </div>
      </dl>
      <p>
        Cọc trước <strong>{money(Math.round(pkg.price * 0.3))}</strong> (30% giá gói) để giữ lịch.
      </p>
    </section>
  )
}
