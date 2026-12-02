// 06-payments.md — cổng thanh toán thử. Thứ tự kiểm tra: 401 → 403 (vai trò) → 404 → 403 (không phải của mình) → 400 → 409.
import { state, requireRole, notFound, conflict, throwIfInvalid, isString, nextId, now, viDate } from '../lib/core.mjs';
import { findClashes } from '../lib/schedule.mjs';
import { findBooking, ensureOwn, bookingPayment, onDepositPaid } from '../lib/bookings.mjs';

const withPaymentId = (url, id) => `${url}${url.includes('?') ? '&' : '?'}paymentId=${id}`;

function findPayment(id) {
  const p = state.payments.find((x) => x.id === id);
  if (!p) throw notFound(`Không tìm thấy giao dịch ${id}.`);
  return p;
}

function create({ user, params, body }) {
  requireRole(user, ['customer'], 'Chỉ khách hàng mới thanh toán được.');
  const b = findBooking(params.id);
  ensureOwn(user, b, 'Bạn không có quyền thanh toán booking này.');

  const fields = {};
  if (!['deposit', 'remaining'].includes(body.type)) fields.type = 'Loại thanh toán phải là deposit hoặc remaining.';
  if (!isString(body.returnUrl) || !body.returnUrl.startsWith('/#/')) fields.returnUrl = 'Đường dẫn trả về phải là route trong app, bắt đầu bằng /#/.';
  else if (body.returnUrl.length > 300) fields.returnUrl = 'Đường dẫn trả về tối đa 300 ký tự.';
  throwIfInvalid(fields);

  if (b.status === 'Hoàn thành' || b.status === 'Đã hủy') throw conflict(`Booking ${b.id} đã ${b.status === 'Đã hủy' ? 'hủy' : 'hoàn thành'}, không thanh toán được.`);
  if (body.type === 'deposit' && b.status !== 'Chờ cọc 30%') throw conflict(`Booking ${b.id} đã cọc 30%.`);
  if (body.type === 'remaining') {
    if (b.status === 'Chờ cọc 30%') throw conflict(`Booking ${b.id} chưa cọc 30%, chưa trả được phần còn lại.`);
    if (b.paidAmount >= b.price) throw conflict(`Booking ${b.id} đã thanh toán đủ.`);
  }

  const id = nextId('pay', 1);
  const payment = {
    id, bookingId: b.id, type: body.type, amount: body.type === 'deposit' ? b.deposit : b.remaining,
    status: 'Chờ thanh toán', failureReason: null, returnUrl: withPaymentId(body.returnUrl, id),
    createdAt: now(), processedAt: null,
  };
  state.payments.push(payment);
  return { status: 201, body: { payment, redirectUrl: `/#/thanh-toan-thu/${id}` } };
}

function read({ user, params }) {
  requireRole(user, ['customer'], 'Bạn không có quyền xem giao dịch này.');
  const p = findPayment(params.id);
  const b = findBooking(p.bookingId);
  ensureOwn(user, b, 'Bạn không có quyền xem giao dịch này.');
  return { status: 200, body: { payment: p, booking: bookingPayment(b) } };
}

function fail(p, reason) {
  p.status = 'Thất bại';
  p.failureReason = reason;
}

function simulate({ user, params, body }) {
  requireRole(user, ['customer'], 'Chỉ khách hàng mới thanh toán được.');
  const p = findPayment(params.id);
  const b = findBooking(p.bookingId);
  ensureOwn(user, b, 'Bạn không có quyền thanh toán giao dịch này.');
  throwIfInvalid(['success', 'failure'].includes(body.result) ? {} : { result: 'Kết quả phải là success hoặc failure.' });
  if (p.status !== 'Chờ thanh toán') throw conflict(`Giao dịch ${p.id} đã có kết quả.`);

  p.processedAt = now();
  const keep = p.type === 'deposit' ? 'Booking vẫn chờ cọc 30%, chưa giữ lịch.' : 'Phần còn lại vẫn chưa được thanh toán.';
  if (body.result === 'failure') {
    fail(p, `Thanh toán thử thất bại: ngân hàng từ chối giao dịch. ${keep}`);
  } else if (p.type === 'deposit') {
    // Cọc thành công chỉ giữ chỗ khi lịch còn trống (brief, mục 3).
    const clashes = b.status === 'Chờ cọc 30%' ? findClashes(b, b.id) : [];
    if (b.status !== 'Chờ cọc 30%') fail(p, `Booking ${b.id} không còn chờ cọc.`);
    else if (clashes.length) {
      fail(p, `Lịch không còn trống: ${clashes.map((x) => `${x.resourceName} đã có lịch ${x.busyStart}–${x.busyEnd}`).join(', ')} ngày ${viDate(b.date)}. ${keep} Studio sẽ liên hệ để đổi giờ.`);
    } else {
      p.status = 'Thành công';
      b.paidAmount += p.amount;
      b.status = 'Đã đặt lịch';
      onDepositPaid(b);
    }
  } else if (b.status !== 'Đã đặt lịch' || b.paidAmount >= b.price) {
    fail(p, `Booking ${b.id} không còn cần thanh toán phần còn lại.`);
  } else {
    p.status = 'Thành công';
    b.paidAmount = b.price;
  }
  return { status: 200, body: { payment: p, booking: bookingPayment(b) } };
}

export const routes = [
  ['POST', '/api/bookings/:id/payments', create],
  ['GET', '/api/payments/:id', read],
  ['POST', '/api/payments/:id/simulate', simulate],
];
