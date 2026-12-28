import { CARD } from './ui.jsx'

// Hình lúc chờ dữ liệu, chỉ để nhìn: DataState.jsx LoadingState mang chữ cho trình đọc màn hình.
// Chuyển động nằm ở index.css (.silk, .bone); người bật "giảm chuyển động" thấy hình đứng yên.

/** Mũ cử nhân có tua vàng, đứng trên dải lụa. */
export function GradCap() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-16">
      <path d="M12 22v10c0 3.3 5.4 6 12 6s12-2.7 12-6V22Z" className="fill-ink-2" />
      <path
        d="M24 9 2.5 19 24 29l21.5-10Z"
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="fill-brand stroke-cream"
      />
      <path d="m24 19 16.5 3.5V33" fill="none" strokeWidth="1.5" strokeLinecap="round" className="stroke-gold-light" />
      <circle cx="24" cy="19" r="1.5" className="fill-gold-light" />
      <path d="M40.5 31.5 38 40h5Z" strokeWidth="1" strokeLinejoin="round" className="fill-gold stroke-gold" />
    </svg>
  )
}

/** Hai dải lụa sáng lướt qua thanh ngang. Phỏng theo Silk Stream của Fragma UI (MIT), màu của GradStudio. */
export function SilkBar() {
  return (
    <span aria-hidden="true" className="silk h-3 w-full max-w-sm rounded-full bg-sand">
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}

const Bone = ({ className }) => <span className={`bone block rounded-full ${className}`} />
const times = (n, render) => Array.from({ length: n }, (_, i) => render(i))

function Card({ className = '' }) {
  return (
    <div className={`${CARD} flex flex-col gap-4 p-4 md:p-6 ${className}`}>
      <Bone className="h-6 w-1/3" />
      <Bone className="h-6 w-3/4" />
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-2/3" />
    </div>
  )
}

const Lines = () => (
  <div className="flex flex-col gap-4">
    {times(4, (i) => (
      <Bone key={i} className={`h-4 ${i % 2 ? 'w-2/3' : 'w-full'}`} />
    ))}
  </div>
)

const cards = (n, grid) => (
  <div className={`grid gap-4 ${grid}`}>
    {times(n, (i) => (
      <Card key={i} />
    ))}
  </div>
)

// Mỗi khung theo đúng bố cục của màn dùng nó, để lúc dữ liệu tới trang ít bị xô.
const SHAPES = {
  lines: <Lines />,
  card: <Card />,
  cards2: cards(2, 'md:grid-cols-2'),
  cards3: cards(3, 'md:grid-cols-2 xl:grid-cols-3'),
  // Danh sách booking của admin: thẻ ở 360 / 768, bảng ở 1280.
  table: (
    <>
      <div className="xl:hidden">{cards(4, 'md:grid-cols-2')}</div>
      <div className={`${CARD} hidden flex-col gap-8 p-6 xl:flex`}>
        {times(5, (i) => (
          <div key={i} className="grid grid-cols-6 gap-6">
            {times(6, (j) => (
              <Bone key={j} className="h-4" />
            ))}
          </div>
        ))}
      </div>
    </>
  ),
  people: (
    <div className="flex flex-col gap-3">
      {times(4, (i) => (
        <div key={i} className={`${CARD} flex items-center gap-3 p-4`}>
          <Bone className="size-10 flex-none" />
          <div className="flex flex-1 flex-col gap-2">
            <Bone className="h-4 w-1/3" />
            <Bone className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  ),
  chat: (
    <div className="grid gap-6 xl:grid-cols-3 xl:items-start">
      <div className={`${CARD} flex flex-col gap-6 p-4 md:p-6 xl:col-span-2`}>
        <Bone className="h-6 w-1/3" />
        <span className="bone h-16 w-2/3 self-end rounded-2xl" />
        <span className="bone h-16 w-3/4 rounded-2xl" />
        <span className="bone h-12 w-1/2 self-end rounded-2xl" />
        <Bone className="h-11 w-full" />
      </div>
      <Card />
    </div>
  ),
  booking: (
    <div className="flex flex-col gap-6">
      <Card />
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Lines />
        </div>
        <Card />
      </div>
    </div>
  ),
  photos: (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
      {times(8, (i) => (
        <span key={i} className="bone aspect-4/3 rounded-lg" />
      ))}
    </div>
  ),
  form: (
    <div className="flex flex-col gap-6">
      {times(3, (i) => (
        <div key={i} className="flex flex-col gap-2">
          <Bone className="h-4 w-1/4" />
          <Bone className="h-11 w-full" />
        </div>
      ))}
    </div>
  ),
}

export function Skeleton({ shape }) {
  return <div aria-hidden="true">{SHAPES[shape]}</div>
}
