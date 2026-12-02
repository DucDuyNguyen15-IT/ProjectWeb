// 10-admin.md — chỉ superadmin. Thứ tự kiểm tra: 401 → 403 → 400 → 409.
import { state, requireRole, conflict, throwIfInvalid, isString, isTime, toMinutes, nextId, now } from '../lib/core.mjs';
import '../lib/bookings.mjs'; // nạp state.settings, state.adminCreatedAt

const publicAdmin = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: state.adminCreatedAt[u.id] ?? null });

function listAdmins({ user }) {
  requireRole(user, ['superadmin'], 'Chỉ superadmin mới quản lý được tài khoản admin.');
  return { status: 200, body: { admins: state.users.filter((u) => u.role === 'admin').map(publicAdmin) } };
}

function createAdmin({ user, body }) {
  requireRole(user, ['superadmin'], 'Chỉ superadmin mới quản lý được tài khoản admin.');
  const fields = {};
  const name = isString(body.name) ? body.name.trim() : '';
  if (name.length < 2 || name.length > 100) fields.name = 'Tên từ 2 đến 100 ký tự.';
  const email = isString(body.email) ? body.email.trim().toLowerCase() : '';
  if (!email) fields.email = 'Nhập e-mail.';
  else if (email.length < 3 || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) fields.email = 'E-mail chưa đúng dạng.';
  if (!isString(body.password) || body.password.length < 8 || body.password.length > 128) fields.password = 'Mật khẩu từ 8 đến 128 ký tự.';
  throwIfInvalid(fields);
  if (state.users.some((u) => u.email.toLowerCase() === email)) throw conflict(`E-mail ${email} đã được dùng.`);

  const admin = { id: nextId('u-admin', 1), name, role: 'admin', email, password: body.password };
  state.users.push(admin);
  state.adminCreatedAt[admin.id] = now();
  return { status: 201, body: { admin: publicAdmin(admin) } };
}

function readSettings({ user }) {
  requireRole(user, ['superadmin'], 'Chỉ superadmin mới xem được cài đặt hệ thống.');
  return { status: 200, body: { settings: state.settings } };
}

function updateSettings({ user, body }) {
  requireRole(user, ['superadmin'], 'Chỉ superadmin mới đổi được cài đặt hệ thống.');
  const fields = {};
  const oh = body.openingHours;
  if (oh === null || typeof oh !== 'object' || Array.isArray(oh)) fields.openingHours = 'Nhập giờ mở cửa và giờ đóng cửa.';
  else {
    const openOk = isTime(oh.open) && toMinutes(oh.open) >= toMinutes('05:00');
    const closeOk = isTime(oh.close) && toMinutes(oh.close) <= toMinutes('23:00');
    if (!openOk) fields['openingHours.open'] = 'Giờ mở cửa phải có dạng HH:mm, từ 05:00.';
    if (!closeOk) fields['openingHours.close'] = 'Giờ đóng cửa phải có dạng HH:mm, tới 23:00.';
    else if (openOk && toMinutes(oh.close) - toMinutes(oh.open) < 240) fields['openingHours.close'] = 'Giờ đóng cửa phải sau giờ mở cửa ít nhất 4 giờ.';
  }
  const h = body.reminderHoursBefore;
  if (!Number.isInteger(h) || h < 1 || h > 168) fields.reminderHoursBefore = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.';
  throwIfInvalid(fields);

  state.settings = { openingHours: { open: oh.open, close: oh.close }, reminderHoursBefore: h, updatedAt: now() };
  return { status: 200, body: { settings: state.settings } };
}

export const routes = [
  ['GET', '/api/admins', listAdmins],
  ['POST', '/api/admins', createAdmin],
  ['GET', '/api/settings', readSettings],
  ['PUT', '/api/settings', updateSettings],
];
