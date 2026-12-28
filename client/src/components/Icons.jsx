// Icon nét (stroke) vẽ bằng SVG, chỉ để trang trí: luôn aria-hidden, chữ bên cạnh mang nghĩa.

function Icon({ children, size = 'size-5', className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={`flex-none ${size} ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export function ChevronDown(props) {
  return (
    <Icon {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  )
}

export function ArrowRight(props) {
  return (
    <Icon {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Icon>
  )
}

export function Bell(props) {
  return (
    <Icon {...props}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </Icon>
  )
}

export function Check(props) {
  return (
    <Icon {...props}>
      <path d="M20 6 9 17l-5-5" />
    </Icon>
  )
}

/** Mắt mở: mật khẩu đang hiện. */
export function EyeOpen(props) {
  return (
    <Icon {...props}>
      <path d="M2.5 12.5C5 8 8.3 6 12 6s7 2 9.5 6.5C19 17 15.7 19 12 19s-7-2-9.5-6.5Z" />
      <circle cx="12" cy="12.5" r="3" />
    </Icon>
  )
}

/** Mắt nhắm, có mi: mật khẩu đang che. */
export function EyeClosed(props) {
  return (
    <Icon {...props}>
      <path d="M2.5 10c2.5 4 5.8 6 9.5 6s7-2 9.5-6" />
      <path d="M12 16v3.5" />
      <path d="m7.2 14.9-1.7 3" />
      <path d="m16.8 14.9 1.7 3" />
    </Icon>
  )
}
