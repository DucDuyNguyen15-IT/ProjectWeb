// 10-admin.md — superadmin only. Order: 401 → 403 → 400 → 409.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, tx, nextId } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { conflict, throwIfInvalid } from '../middleware/errors.js';
import { isString, isObject, isTime, toMinutes } from '../middleware/check.js';
import { vnIso } from '../services/time.js';

const r = Router();

const publicAdmin = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: vnIso(u.created_at) });
const publicSettings = (s) => ({
  openingHours: { open: s.open_time, close: s.close_time },
  reminderHoursBefore: s.reminder_hours_before,
  updatedAt: vnIso(s.updated_at),
});

r.get('/admins', async (req, res) => {
  need(req, ['superadmin'], 'Chỉ superadmin mới quản lý được tài khoản admin.');
  const { rows } = await query(
    "SELECT id, name, email, role, created_at FROM users WHERE role = 'admin' ORDER BY created_at, id",
  );
  res.json({ admins: rows.map(publicAdmin) });
});

r.post('/admins', async (req, res) => {
  need(req, ['superadmin'], 'Chỉ superadmin mới tạo được tài khoản admin.');
  const { body } = req;
  const fields = {};
  const name = isString(body.name) ? body.name.trim() : '';
  if (name.length < 2 || name.length > 100) fields.name = 'Tên từ 2 đến 100 ký tự.';
  const email = isString(body.email) ? body.email.trim().toLowerCase() : '';
  if (!email) fields.email = 'Nhập e-mail.';
  else if (email.length < 3 || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email))
    fields.email = 'E-mail chưa đúng dạng.';
  if (!isString(body.password) || body.password.length < 8 || body.password.length > 128)
    fields.password = 'Mật khẩu từ 8 đến 128 ký tự.';
  throwIfInvalid(fields);

  const taken = () => conflict(`E-mail ${email} đã được dùng.`);
  if ((await query('SELECT 1 FROM users WHERE email = $1', [email])).rowCount) throw taken();
  const hash = await bcrypt.hash(body.password, 10);
  // The role is always 'admin': body.role is never read.
  const admin = await tx(async (db) => {
    const id = `u-admin-${await nextId(db, 'u-admin')}`;
    const {
      rows: [u],
    } = await db.query(
      "INSERT INTO users (id, name, role, email, password_hash, created_at) VALUES ($1,$2,'admin',$3,$4,now()) ON CONFLICT (email) DO NOTHING RETURNING *",
      [id, name, email, hash],
    );
    if (!u) throw taken(); // another request took the e-mail meanwhile; the rollback gives the id back
    return u;
  });
  res.status(201).json({ admin: publicAdmin(admin) });
});

r.get('/settings', async (req, res) => {
  need(req, ['superadmin'], 'Chỉ superadmin mới xem được cài đặt hệ thống.');
  const {
    rows: [s],
  } = await query('SELECT * FROM settings WHERE id = 1');
  res.json({ settings: publicSettings(s) });
});

r.put('/settings', async (req, res) => {
  need(req, ['superadmin'], 'Chỉ superadmin mới đổi được cài đặt hệ thống.');
  const { body } = req;
  const fields = {};
  const oh = body.openingHours;
  if (!isObject(oh)) fields.openingHours = 'Nhập giờ mở cửa và giờ đóng cửa.';
  else {
    const openOk = isTime(oh.open) && toMinutes(oh.open) >= toMinutes('05:00');
    const closeOk = isTime(oh.close) && toMinutes(oh.close) <= toMinutes('23:00');
    if (!openOk) fields['openingHours.open'] = 'Giờ mở cửa phải có dạng HH:mm, từ 05:00.';
    if (!closeOk) fields['openingHours.close'] = 'Giờ đóng cửa phải có dạng HH:mm, tới 23:00.';
    else if (openOk && toMinutes(oh.close) - toMinutes(oh.open) < 240)
      fields['openingHours.close'] = 'Giờ đóng cửa phải sau giờ mở cửa ít nhất 4 giờ.';
  }
  const h = body.reminderHoursBefore;
  if (!Number.isInteger(h) || h < 1 || h > 168)
    fields.reminderHoursBefore = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.';
  throwIfInvalid(fields);

  const {
    rows: [s],
  } = await query(
    'UPDATE settings SET open_time = $1, close_time = $2, reminder_hours_before = $3, updated_at = now() WHERE id = 1 RETURNING *',
    [oh.open, oh.close, h],
  );
  res.json({ settings: publicSettings(s) });
});

export default r;
