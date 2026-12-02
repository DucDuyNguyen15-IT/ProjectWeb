// 05-bookings.md. Thứ tự kiểm tra: 401 → 403 (vai trò) → 404 (id trên path) → 403 (không phải của mình)
// → 400 → 404 (id trong body) → 409.
import { state, requireRole, notFound, conflict, throwIfInvalid, isString, nextId, now, viDate } from '../lib/core.mjs';
import { validateSlot, findClashes, namedSlot } from '../lib/schedule.mjs';
import {
  BOOKING_STATUSES, vnd, findBooking, ensureCanView, ensureOwn, publicBooking,
  onRescheduled, onCancelled,
} from '../lib/bookings.mjs';

const nonEmpty = (v) => isString(v) && v.trim() !== '';

function create({ user, body }) {
  requireRole(user, ['admin'], 'Chỉ admin mới tạo được booking.');

  const fields = {};
  if (!nonEmpty(body.conversationId)) fields.conversationId = 'Chọn hội thoại.';
  if (!nonEmpty(body.proposalId)) fields.proposalId = 'Chọn đề xuất lịch.';
  const service = state.catalog.services.find((s) => s.packages.some((p) => p.id === body.packageId));
  const pkg = service && service.packages.find((p) => p.id === body.packageId);
  if (!nonEmpty(body.packageId)) fields.packageId = 'Chọn gói.';
  else if (!pkg) fields.packageId = 'Gói không tồn tại.';
  const shootType = isString(body.shootType) ? body.shootType.trim() : '';
  if (!shootType) fields.shootType = 'Nhập loại buổi chụp.';
  else if (shootType.length > 100) fields.shootType = 'Loại buổi chụp tối đa 100 ký tự.';
  const extraIds = body.extraIds ?? [];
  const validExtra = (id) => state.catalog.extras.some((x) => x.id === id);
  if (!Array.isArray(extraIds) || !extraIds.every(validExtra) || new Set(extraIds).size !== extraIds.length) fields.extraIds = 'Dịch vụ thêm không hợp lệ.';
  const quantity = body.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 200) fields.quantity = 'Số lượng phải là số nguyên từ 1 đến 200.';
  const note = body.note ?? null;
  if (note !== null && (!isString(note) || note.length > 500)) fields.note = 'Ghi chú tối đa 500 ký tự.';
  throwIfInvalid(fields);

  const c = state.conversations.find((x) => x.id === body.conversationId);
  if (!c) throw notFound('Không tìm thấy hội thoại.');
  const p = c.proposals.find((x) => x.id === body.proposalId);
  if (!p) throw notFound('Không tìm thấy đề xuất.');
  if (p.status !== 'Đã đồng ý') throw conflict('Khách chưa đồng ý đề xuất này, chưa tạo được booking.');
  const existing = state.bookings.find((b) => b.conversationId === c.id && b.proposalId === p.id);
  if (existing) throw conflict(`Đề xuất này đã có booking ${existing.id}.`);

  const price = pkg.price * quantity;
  const deposit = Math.round(price * 0.3);
  const booking = {
    id: nextId('GS', 1024), status: 'Chờ cọc 30%',
    customer: c.customer, conversationId: c.id, proposalId: p.id,
    service: { id: service.id, name: service.name },
    package: { id: pkg.id, name: pkg.name, durationMinutes: pkg.durationMinutes, editedPhotos: pkg.editedPhotos },
    shootType, quantity, date: p.date, makeup: p.makeup, shoot: p.shoot,
    extras: extraIds.map((id) => ({ id, name: state.catalog.extras.find((x) => x.id === id).name })),
    price, deposit, remaining: price - deposit, paidAmount: 0,
    finalLink: null, note, cancelReason: null, createdAt: now(),
    selectedPhotoIds: [],
  };
  state.bookings.push(booking);
  return { status: 201, body: { booking: publicBooking(booking) } };
}

function list({ user, query }) {
  requireRole(user, ['customer', 'admin']);
  if (query.status !== undefined) throwIfInvalid(BOOKING_STATUSES.includes(query.status) ? {} : { status: 'Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy.' });
  const rows = state.bookings
    .filter((b) => user.role === 'admin' || b.customer.id === user.id)
    .filter((b) => query.status === undefined || b.status === query.status)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .map(publicBooking);
  return { status: 200, body: { bookings: rows } };
}

function detail({ user, params }) {
  requireRole(user, ['customer', 'admin', 'staff'], 'Bạn không có quyền xem booking này.');
  const b = findBooking(params.id);
  ensureCanView(user, b);
  return { status: 200, body: { booking: publicBooking(b) } };
}

const closedMessage = (b, what) => `Booking ${b.id} đã ${b.status === 'Đã hủy' ? 'hủy' : 'hoàn thành'}, ${what}.`;

function reschedule({ user, params, body }) {
  requireRole(user, ['admin'], 'Chỉ admin mới đổi được booking.');
  const b = findBooking(params.id);
  throwIfInvalid(validateSlot(body, { futureOnly: true }));
  if (b.status === 'Đã hủy' || b.status === 'Hoàn thành') throw conflict(closedMessage(b, 'không đổi được'));
  const slot = { date: body.date, makeup: body.makeup ?? null, shoot: body.shoot };
  const clashes = findClashes(slot, b.id);
  if (clashes.length) throw conflict(`Trùng lịch: ${clashes.map((x) => `${x.resourceName} đã có lịch ${x.busyStart}–${x.busyEnd}`).join(', ')} ngày ${viDate(body.date)}.`);

  Object.assign(b, { date: body.date }, namedSlot(slot));
  onRescheduled(b);
  return { status: 200, body: { booking: publicBooking(b) } };
}

function cancel({ user, params, body }) {
  requireRole(user, ['admin'], 'Chỉ admin mới hủy được booking.');
  const b = findBooking(params.id);
  const reason = isString(body.reason) ? body.reason.trim() : '';
  if (!reason) throwIfInvalid({ reason: 'Nhập lý do hủy.' });
  if (reason.length > 500) throwIfInvalid({ reason: 'Lý do hủy tối đa 500 ký tự.' });
  if (b.status === 'Đã hủy') throw conflict(`Booking ${b.id} đã hủy.`);
  if (b.status === 'Hoàn thành') throw conflict(`Booking ${b.id} đã hoàn thành, không hủy được.`);
  b.status = 'Đã hủy';
  b.cancelReason = reason;
  onCancelled(b);
  return { status: 200, body: { booking: publicBooking(b) } };
}

function finalLink({ user, params, body }) {
  requireRole(user, ['admin'], 'Chỉ admin mới thêm được link file.');
  const b = findBooking(params.id);
  const url = isString(body.url) ? body.url.trim() : '';
  if (!url) throwIfInvalid({ url: 'Nhập link file ảnh.' });
  if (!url.startsWith('https://')) throwIfInvalid({ url: 'Link phải bắt đầu bằng https://.' });
  if (url.length < 12 || url.length > 500) throwIfInvalid({ url: 'Link từ 12 đến 500 ký tự.' });
  if (b.status === 'Chờ cọc 30%') throw conflict(`Booking ${b.id} chưa cọc, chưa thêm được link file.`);
  if (b.status !== 'Đã đặt lịch') throw conflict(closedMessage(b, 'không thêm link được'));
  b.finalLink = url;
  return { status: 200, body: { booking: publicBooking(b) } };
}

function receive({ user, params }) {
  requireRole(user, ['customer'], 'Chỉ khách hàng mới nhận ảnh được.');
  const b = findBooking(params.id);
  ensureOwn(user, b, 'Bạn không có quyền nhận ảnh của booking này.');
  if (b.status !== 'Đã đặt lịch') {
    throw conflict(b.status === 'Chờ cọc 30%' ? `Booking ${b.id} chưa cọc 30%.` : closedMessage(b, 'không nhận ảnh lại được'));
  }
  if (!b.finalLink) throw conflict('Studio chưa gửi link file ảnh.');
  if (b.paidAmount < b.price) throw conflict(`Còn ${vnd(b.price - b.paidAmount)} chưa thanh toán. Thanh toán phần còn lại trước khi nhận ảnh.`);
  b.status = 'Hoàn thành';
  if (b.proposalId && b.conversationId) {
    const c = state.conversations.find((x) => x.id === b.conversationId);
    if (c) c.status = 'Hoàn thành';
  }
  return { status: 200, body: { booking: publicBooking(b) } };
}

export const routes = [
  ['POST', '/api/bookings', create],
  ['GET', '/api/bookings', list],
  ['GET', '/api/bookings/:id', detail],
  ['PATCH', '/api/bookings/:id', reschedule],
  ['POST', '/api/bookings/:id/cancel', cancel],
  ['PUT', '/api/bookings/:id/final-link', finalLink],
  ['POST', '/api/bookings/:id/receive', receive],
];
