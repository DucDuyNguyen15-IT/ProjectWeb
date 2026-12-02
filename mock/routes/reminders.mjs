// 07-reminders.md — nhắc lịch của khách đang đăng nhập.
import { state, requireRole } from '../lib/core.mjs';
import { publicReminder } from '../lib/bookings.mjs';

function list({ user }) {
  requireRole(user, ['customer'], 'Chỉ khách hàng mới xem được nhắc lịch.');
  const mine = new Set(state.bookings.filter((b) => b.customer.id === user.id).map((b) => b.id));
  const rows = state.reminders
    .filter((r) => mine.has(r.bookingId))
    .sort((a, b) => b.sendAt.localeCompare(a.sendAt))
    .map(publicReminder);
  return { status: 200, body: { reminders: rows } };
}

export const routes = [
  ['GET', '/api/reminders', list],
];
