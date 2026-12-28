import { Link } from 'react-router'

/**
 * Bộ lọc theo trạng thái, mỗi ô kèm số lượng; nằm trên banner tối. Bộ lọc ở URL (?trang-thai=…).
 * items: danh sách đầy đủ từ API, null khi chưa tải xong.
 */
export default function StatFilters({ base, statuses, items, current }) {
  const tiles = [
    { label: 'Tất cả', to: base, active: !current, count: items?.length },
    ...statuses.map((s) => ({
      label: s,
      to: `${base}?trang-thai=${encodeURIComponent(s)}`,
      active: current === s,
      count: items?.filter((x) => x.status === s).length,
    })),
  ]
  return (
    <nav aria-label="Lọc theo trạng thái" className="pt-4">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map((t, i) => (
          <li key={t.label} className={i === 0 ? 'col-span-2 md:col-span-1' : ''}>
            <Link
              to={t.to}
              aria-current={t.active ? 'page' : undefined}
              className={`flex h-full flex-col gap-1 rounded-2xl border p-4 ${
                t.active
                  ? 'border-gold-light bg-gold-light text-ink'
                  : 'border-paper/40 bg-ink/60 text-paper hover:border-gold-light'
              }`}
            >
              <span className="font-serif text-3xl">{t.count ?? '…'}</span>
              <span className="font-semibold">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
