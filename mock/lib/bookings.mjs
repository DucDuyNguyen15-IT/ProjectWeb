// Phần dùng chung của 05–10 (Dự): dữ liệu booking/việc/nhắc lịch/ảnh/thanh toán trong bộ nhớ,
// quyền xem booking, dạng trả về, và các việc xảy ra khi booking được cọc hoặc đổi giờ.
import { state, load, notFound, forbidden, nextId, now, viDate, TODAY } from './core.mjs';

// state.bookings do core.mjs nạp từ mock/data/bookings.json. Phần còn lại nạp ở đây.
state.jobs = load('jobs', []);
state.reminders = load('reminders', []);
state.photos = load('photos', []);
state.payments = [];
const adminData = load('admin', { settings: { openingHours: { open: '08:00', close: '20:00' }, reminderHoursBefore: 24, updatedAt: null }, adminCreatedAt: {} });
state.settings = adminData.settings;
state.adminCreatedAt = adminData.adminCreatedAt;

export const BOOKING_STATUSES = ['Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];

// 1260000 → "1.260.000đ"
export const vnd = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`;

export function paymentStatus(b) {
  if (b.paidAmount <= 0) return 'Chưa thanh toán';
  if (b.paidAmount >= b.price) return 'Đã thanh toán đủ';
  return 'Đã cọc 30%';
}

export function findBooking(id) {
  const b = state.bookings.find((x) => x.id === id);
  if (!b) throw notFound(`Không tìm thấy booking ${id}.`);
  return b;
}

// Nhân viên "được giao" booking khi là thợ makeup/thợ chụp của nó, hoặc có một việc của nó (vd. chỉnh ảnh).
export const isAssigned = (user, b) =>
  b.makeup?.staffId === user.id || b.shoot?.staffId === user.id
  || state.jobs.some((j) => j.bookingId === b.id && j.staffId === user.id);

// customer: booking của mình; staff: booking được giao; admin: mọi booking.
export function ensureCanView(user, b, message = 'Bạn không có quyền xem booking này.') {
  if (user.role === 'customer' && b.customer.id !== user.id) throw forbidden(message);
  if (user.role === 'staff' && !isAssigned(user, b)) throw forbidden(message);
}

export function ensureOwn(user, b, message) {
  if (b.customer.id !== user.id) throw forbidden(message);
}

// Dạng `booking` của 05-bookings.md (bỏ field nội bộ, thêm paymentStatus).
export function publicBooking(b) {
  const { selectedPhotoIds, ...rest } = b;
  return { ...rest, paymentStatus: paymentStatus(b) };
}

export const bookingPayment = (b) => ({ id: b.id, status: b.status, paidAmount: b.paidAmount, paymentStatus: paymentStatus(b) });

// ---- nhắc lịch (07) ----
const WEEKDAYS = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'];
const weekday = (date) => WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];

// Thời điểm giờ Việt Nam trừ đi h giờ, viết lại dạng "YYYY-MM-DDTHH:mm:00+07:00".
function minusHours(date, time, h) {
  const t = new Date(`${date}T${time}:00+07:00`).getTime() - h * 3600 * 1000;
  return `${new Date(t + 7 * 3600 * 1000).toISOString().slice(0, 16)}:00+07:00`;
}

function reminderFields(b) {
  const milestone = b.makeup
    ? { label: `Makeup với ${b.makeup.staffName}`, date: b.date, start: b.makeup.start }
    : { label: `Chụp với ${b.shoot.staffName}`, date: b.date, start: b.shoot.start };
  const sendAt = minusHours(b.date, milestone.start, state.settings.reminderHoursBefore);
  const day = `${weekday(b.date)} ${viDate(b.date)}`;
  const text = b.makeup
    ? `Nhắc lịch ${b.id}: ${day}, makeup với ${b.makeup.staffName} lúc ${b.makeup.start}, sau đó chụp với ${b.shoot.staffName} ở ${b.shoot.roomName} ${b.shoot.start}–${b.shoot.end}.`
    : `Nhắc lịch ${b.id}: ${day}, chụp với ${b.shoot.staffName} ở ${b.shoot.roomName} lúc ${b.shoot.start}.`;
  // Mock không gửi e-mail thật: gửi trước "hôm nay" của mock thì coi như đã gửi.
  const emailStatus = sendAt < `${TODAY}T00:00:00+07:00` ? 'Đã gửi' : 'Chờ gửi';
  return { milestone, sendAt, text, emailStatus };
}

// ---- việc của nhân viên (08) ----
function slotJobs(b) {
  const jobs = [];
  if (b.makeup) jobs.push({ staffId: b.makeup.staffId, task: 'makeup', title: `Makeup cho ${b.customer.name}`, date: b.date, start: b.makeup.start, end: b.makeup.end, place: 'Khu makeup' });
  jobs.push({ staffId: b.shoot.staffId, task: 'photo', title: `Chụp ${b.shootType} cho ${b.customer.name}`, date: b.date, start: b.shoot.start, end: b.shoot.end, place: b.shoot.roomName });
  return jobs;
}

// Cọc thành công: giao việc makeup/chụp và tạo một nhắc lịch.
export function onDepositPaid(b) {
  for (const j of slotJobs(b)) state.jobs.push({ id: nextId('job', 3), bookingId: b.id, ...j, status: 'Chưa bắt đầu', updatedAt: now() });
  state.reminders.push({ id: nextId('rem', 2), bookingId: b.id, channels: ['email', 'account'], ...reminderFields(b) });
}

// Đổi giờ: việc makeup/chụp và nhắc lịch đi theo giờ mới.
export function onRescheduled(b) {
  const wanted = slotJobs(b);
  for (const task of ['makeup', 'photo']) {
    const existing = state.jobs.find((j) => j.bookingId === b.id && j.task === task);
    const next = wanted.find((j) => j.task === task);
    if (existing && next) Object.assign(existing, next, { updatedAt: now() });
    else if (existing && !next) state.jobs.splice(state.jobs.indexOf(existing), 1);
    else if (!existing && next && b.status === 'Đã đặt lịch') state.jobs.push({ id: nextId('job', 3), bookingId: b.id, ...next, status: 'Chưa bắt đầu', updatedAt: now() });
  }
  for (const r of state.reminders.filter((x) => x.bookingId === b.id && x.emailStatus !== 'Đã hủy')) Object.assign(r, reminderFields(b));
}

export function onCancelled(b) {
  for (const r of state.reminders.filter((x) => x.bookingId === b.id && x.emailStatus === 'Chờ gửi')) r.emailStatus = 'Đã hủy';
}

// Dạng `job` của 08-jobs.md.
export function publicJob(j) {
  const b = state.bookings.find((x) => x.id === j.bookingId);
  const { staffId, ...rest } = j;
  return {
    id: j.id, bookingId: j.bookingId, bookingStatus: b.status, customer: b.customer, packageName: b.package.name,
    ...Object.fromEntries(Object.entries(rest).filter(([k]) => !['id', 'bookingId'].includes(k))),
  };
}

export const publicReminder = ({ id, bookingId, milestone, sendAt, channels, emailStatus, text }) =>
  ({ id, bookingId, milestone, sendAt, channels, emailStatus, text });

export const publicPhoto = ({ id, url, name, uploadedBy, uploadedAt }) => ({ id, url, name, uploadedBy, uploadedAt });
