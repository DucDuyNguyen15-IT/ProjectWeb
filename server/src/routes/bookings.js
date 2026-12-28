// 05-bookings.md. Check order: 401 → 403 (role) → 404 (path id) → 403 (not the caller's) → 400 → 404 (body ids) → 409.
import { Router } from 'express';
import { pool, tx, nextId } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { forbidden, notFound, conflict, throwIfInvalid } from '../middleware/errors.js';
import { isString, nonEmpty } from '../middleware/check.js';
import { conversationChanged } from '../realtime.js';
import { pricing, vnd } from '../services/money.js';
import { resources, validateSlot, pickSlot, checkSlot, suggestionText, lockSchedule } from '../services/schedule.js';
import { viDate } from '../services/time.js';
import {
  BOOKING_STATUSES,
  loadBooking,
  listBookings,
  publicBooking,
  publicBookings,
  onRescheduled,
  useHeldDeposit,
} from '../services/bookings.js';
import { planReminders, cancelReminders } from '../services/reminders.js';

const r = Router();
const closed = (b) => b.status === 'Đã hủy' || b.status === 'Hoàn thành';
const closedWord = (b) => (b.status === 'Đã hủy' ? 'hủy' : 'hoàn thành');

r.post('/bookings', async (req, res) => {
  need(req, ['admin'], 'Chỉ admin mới tạo được booking.');
  const body = req.body;
  const fields = {};
  const idField = (key, missing, label) => {
    if (!nonEmpty(body[key])) fields[key] = missing;
    else if (body[key].length > 50) fields[key] = `${label} tối đa 50 ký tự.`;
  };
  idField('conversationId', 'Chọn hội thoại.', 'Mã hội thoại');
  idField('proposalId', 'Chọn đề xuất lịch.', 'Mã đề xuất');
  let pkg = null;
  if (!nonEmpty(body.packageId)) fields.packageId = 'Chọn gói.';
  else {
    pkg = (await pool.query('SELECT * FROM packages WHERE id = $1', [body.packageId])).rows[0];
    if (!pkg) fields.packageId = 'Gói không tồn tại.';
  }
  const shootType = isString(body.shootType) ? body.shootType.trim() : '';
  if (!shootType) fields.shootType = 'Nhập loại buổi chụp.';
  else if (shootType.length > 100) fields.shootType = 'Loại buổi chụp tối đa 100 ký tự.';
  const extraIds = body.extraIds ?? [];
  const { rows: allExtras } = await pool.query('SELECT id, name FROM extras ORDER BY sort');
  if (
    !Array.isArray(extraIds) ||
    !extraIds.every((id) => allExtras.some((x) => x.id === id)) ||
    new Set(extraIds).size !== extraIds.length
  ) {
    fields.extraIds = 'Dịch vụ thêm không hợp lệ.';
  }
  const quantity = body.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 200)
    fields.quantity = 'Số lượng phải là số nguyên từ 1 đến 200.';
  const note = body.note ?? null;
  if (note !== null && (!isString(note) || note.length > 500)) fields.note = 'Ghi chú tối đa 500 ký tự.';
  throwIfInvalid(fields);

  const booking = await tx(async (db) => {
    const c = (await db.query('SELECT id, customer_id FROM conversations WHERE id = $1', [body.conversationId]))
      .rows[0];
    if (!c) throw notFound(`Không tìm thấy hội thoại ${body.conversationId}.`);
    const p = (
      await db.query('SELECT * FROM proposals WHERE id = $1 AND conversation_id = $2 FOR UPDATE', [
        body.proposalId,
        c.id,
      ])
    ).rows[0];
    if (!p) throw notFound(`Không tìm thấy đề xuất ${body.proposalId} trong hội thoại ${c.id}.`);
    if (p.status !== 'Đã đồng ý') throw conflict('Khách chưa đồng ý đề xuất này, chưa tạo được booking.');
    const existing = (await db.query('SELECT id FROM bookings WHERE proposal_id = $1', [p.id])).rows[0];
    if (existing) throw conflict(`Đề xuất này đã có booking ${existing.id}.`);

    const slot = pickSlot({ date: p.date, makeup: p.makeup, shoot: p.shoot });
    const m = pricing(pkg.price, quantity);
    const extras = extraIds.map((id) => ({ id, name: allExtras.find((x) => x.id === id).name }));
    const id = `GS-${await nextId(db, 'GS')}`;
    await db.query(
      `INSERT INTO bookings (id, status, customer_id, conversation_id, proposal_id, package_id, shoot_type, quantity, date,
        makeup, shoot, extras, price, deposit, remaining, paid_amount, note, created_at,
        package_name, duration_minutes, edited_photos) VALUES ($1,'Chờ cọc 30%',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,0,$15,now(),$16,$17,$18)`,
      [
        id,
        c.customer_id,
        c.id,
        p.id,
        pkg.id,
        shootType,
        quantity,
        slot.date,
        slot.makeup && JSON.stringify(slot.makeup),
        JSON.stringify(slot.shoot),
        JSON.stringify(extras),
        m.price,
        m.deposit,
        m.remaining,
        note,
        pkg.name,
        pkg.duration_minutes,
        pkg.edited_photos,
      ],
    );
    return publicBooking(db, await loadBooking(db, id, req.user));
  });
  conversationChanged(booking.conversationId); // the chat card now links to the booking
  res.status(201).json({ booking });
});

r.get('/bookings', async (req, res) => {
  need(req, ['customer', 'admin'], 'Bạn không có quyền xem danh sách booking.');
  const { status } = req.query;
  if (status !== undefined)
    throwIfInvalid(
      BOOKING_STATUSES.includes(status)
        ? {}
        : { status: 'Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy.' },
    );
  res.json({ bookings: await publicBookings(pool, await listBookings(pool, req.user, status ?? null)) });
});

r.get('/bookings/:id', async (req, res) => {
  const msg = 'Bạn không có quyền xem booking này.';
  need(req, ['customer', 'admin', 'staff'], msg);
  const b = await loadBooking(pool, req.params.id, req.user);
  if (!b.can_view) throw forbidden(msg);
  res.json({ booking: await publicBooking(pool, b) });
});

r.patch('/bookings/:id', async (req, res) => {
  need(req, ['admin'], 'Chỉ admin mới đổi được booking.');
  await loadBooking(pool, req.params.id, req.user);
  throwIfInvalid(validateSlot(req.body, await resources(pool), { futureOnly: true }));
  const slot = pickSlot(req.body);
  const booking = await tx(async (db) => {
    await lockSchedule(db);
    const b = await loadBooking(db, req.params.id, req.user, { forUpdate: true });
    if (closed(b)) throw conflict(`Booking ${b.id} đã ${closedWord(b)}, không đổi được.`);
    const result = await checkSlot(db, slot, b.id);
    if (!result.available) {
      throw conflict(
        `Trùng lịch: ${result.clashes.map((x) => `${x.resourceName} đã có lịch ${x.busyStart}–${x.busyEnd}`).join(', ')} ngày ${viDate(slot.date)}. ${suggestionText(result)}`,
      );
    }
    await db.query('UPDATE bookings SET date = $2, makeup = $3, shoot = $4 WHERE id = $1', [
      b.id,
      slot.date,
      slot.makeup && JSON.stringify(slot.makeup),
      JSON.stringify(slot.shoot),
    ]);
    if (b.status === 'Chờ cọc 30%') await useHeldDeposit(db, b);
    const moved = await loadBooking(db, b.id, req.user);
    await onRescheduled(db, moved);
    if (moved.status === 'Đã đặt lịch') await planReminders(db, b.id);
    return publicBooking(db, moved);
  });
  res.json({ booking });
});

r.post('/bookings/:id/cancel', async (req, res) => {
  need(req, ['admin'], 'Chỉ admin mới hủy được booking.');
  await loadBooking(pool, req.params.id, req.user);
  const reason = isString(req.body.reason) ? req.body.reason.trim() : '';
  if (!reason) throwIfInvalid({ reason: 'Nhập lý do hủy.' });
  if (reason.length > 500) throwIfInvalid({ reason: 'Lý do hủy tối đa 500 ký tự.' });
  const booking = await tx(async (db) => {
    await lockSchedule(db);
    const b = await loadBooking(db, req.params.id, req.user, { forUpdate: true });
    if (b.status === 'Đã hủy') throw conflict(`Booking ${b.id} đã hủy.`);
    if (b.status === 'Hoàn thành') throw conflict(`Booking ${b.id} đã hoàn thành, không hủy được.`);
    await db.query("UPDATE bookings SET status = 'Đã hủy', cancel_reason = $2 WHERE id = $1", [b.id, reason]);
    await cancelReminders(db, b.id);
    return publicBooking(db, await loadBooking(db, b.id, req.user));
  });
  res.json({ booking });
});

r.put('/bookings/:id/final-link', async (req, res) => {
  need(req, ['admin'], 'Chỉ admin mới thêm được link file.');
  await loadBooking(pool, req.params.id, req.user);
  const url = isString(req.body.url) ? req.body.url.trim() : '';
  if (!url) throwIfInvalid({ url: 'Nhập link file ảnh.' });
  if (!url.startsWith('https://')) throwIfInvalid({ url: 'Link phải bắt đầu bằng https://.' });
  if (url.length < 12 || url.length > 500) throwIfInvalid({ url: 'Link từ 12 đến 500 ký tự.' });
  const booking = await tx(async (db) => {
    const b = await loadBooking(db, req.params.id, req.user, { forUpdate: true });
    if (b.status === 'Chờ cọc 30%') throw conflict(`Booking ${b.id} chưa cọc, chưa thêm được link file.`);
    if (b.status !== 'Đã đặt lịch') throw conflict(`Booking ${b.id} đã ${closedWord(b)}, không thêm link được.`);
    await db.query('UPDATE bookings SET final_link = $2 WHERE id = $1', [b.id, url]);
    return publicBooking(db, await loadBooking(db, b.id, req.user));
  });
  res.json({ booking });
});

r.post('/bookings/:id/receive', async (req, res) => {
  need(req, ['customer'], 'Chỉ khách hàng mới nhận ảnh được.');
  const booking = await tx(async (db) => {
    const b = await loadBooking(db, req.params.id, req.user, { forUpdate: true });
    if (!b.can_view) throw forbidden('Bạn không có quyền với booking này.');
    if (b.status === 'Chờ cọc 30%') throw conflict(`Booking ${b.id} đang Chờ cọc 30%, chưa nhận ảnh được.`);
    if (b.status !== 'Đã đặt lịch') throw conflict(`Booking ${b.id} đã ${closedWord(b)}.`);
    if (!b.final_link) throw conflict('Studio chưa gửi link file ảnh.');
    if (b.paid_amount < b.price)
      throw conflict(
        `Còn ${vnd(b.price - b.paid_amount)} chưa thanh toán. Thanh toán phần còn lại trước khi nhận ảnh.`,
      );
    await db.query("UPDATE bookings SET status = 'Hoàn thành' WHERE id = $1", [b.id]);
    if (b.proposal_id && b.conversation_id)
      // Not when the customer has started the next session: conversation reopened, or a newer proposal.
      await db.query(
        `UPDATE conversations c SET status = 'Hoàn thành' WHERE c.id = $1 AND c.status = 'Đã chốt lịch' AND NOT EXISTS (
           SELECT 1 FROM proposals n JOIN proposals mine ON mine.id = $2
            WHERE n.conversation_id = c.id AND n.created_at > mine.created_at)`,
        [b.conversation_id, b.proposal_id],
      );
    return publicBooking(db, await loadBooking(db, b.id, req.user));
  });
  if (booking.conversationId) conversationChanged(booking.conversationId);
  res.json({ booking });
});

export default r;
