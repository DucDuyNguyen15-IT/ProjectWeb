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
    <nav aria-label="Lọc theo trạng thái" className="pt-1 md:pt-3">
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-5 md:gap-3">
        {tiles.map((t, i) => (
          <li key={t.label} className={i === 0 ? 'col-span-2 md:col-span-1' : ''}>
            <Link
              to={t.to}
              aria-current={t.active ? 'page' : undefined}
              className={`press flex h-full min-h-11 items-center gap-2 rounded-2xl border px-4 py-2 focus-visible:outline-gold-light md:flex-col md:px-3 xl:px-4 md:items-start md:gap-1 md:py-3 ${
                t.active
                  ? 'border-gold-light bg-gold-light text-ink'
                  : 'border-paper/40 bg-ink/60 text-paper hover:border-gold-light'
              }`}
            >
              <span className="font-serif text-xl md:text-3xl">{t.count ?? '…'}</span>
              <span className="font-semibold">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
