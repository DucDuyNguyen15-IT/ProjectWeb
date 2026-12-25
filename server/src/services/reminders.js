// 07-reminders.md — reminders of a booking (R4) and the e-mail run of `npm run reminders` (R9).
import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { tx, nextId } from '../db/pool.js';
import { vnIso, viDate, minusHours, weekday } from './time.js';

// milestone, sendAt and text of a booking's reminder, worked out from the booking as it is now (mock reminderFields).
async function reminderFields(client, bookingId) {
  const {
    rows: [b],
  } = await client.query('SELECT id, date, makeup, shoot FROM bookings WHERE id = $1', [bookingId]);
  const ids = [b.makeup?.staffId, b.shoot.staffId, b.shoot.roomId].filter(Boolean);
  const { rows: names } = await client.query(
    'SELECT id, name FROM users WHERE id = ANY($1) UNION ALL SELECT id, name FROM rooms WHERE id = ANY($1)',
    [ids],
  );
  const name = (id) => names.find((n) => n.id === id)?.name ?? id;
  const shootStaff = name(b.shoot.staffId);
  const room = name(b.shoot.roomId);
  const milestone = b.makeup
    ? { label: `Makeup với ${name(b.makeup.staffId)}`, date: b.date, start: b.makeup.start }
    : { label: `Chụp với ${shootStaff}`, date: b.date, start: b.shoot.start };
  const {
    rows: [s],
  } = await client.query('SELECT reminder_hours_before FROM settings WHERE id = 1');
  const sendAt = minusHours(b.date, milestone.start, s.reminder_hours_before);
  const day = `${weekday(b.date)} ${viDate(b.date)}`;
  const text = b.makeup
    ? `Nhắc lịch ${b.id}: ${day}, makeup với ${name(b.makeup.staffId)} lúc ${b.makeup.start}, sau đó chụp với ${shootStaff} ở ${room} ${b.shoot.start}–${b.shoot.end}.`
    : `Nhắc lịch ${b.id}: ${day}, chụp với ${shootStaff} ở ${room} lúc ${b.shoot.start}.`;
  return { milestone, sendAt, text };
}

// Called inside the caller's transaction after the deposit (one reminder) or a reschedule (pending reminders follow the new time).
export async function planReminders(client, bookingId) {
  const { milestone, sendAt, text } = await reminderFields(client, bookingId);
  const upd = await client.query(
    "UPDATE reminders SET milestone = $2, send_at = $3, text = $4 WHERE booking_id = $1 AND email_status = 'Chờ gửi'",
    [bookingId, JSON.stringify(milestone), sendAt, text],
  );
  if (upd.rowCount) return;
  // A repeated call for the same milestone (e.g. a replayed payment result) adds nothing.
  const same = await client.query('SELECT 1 FROM reminders WHERE booking_id = $1 AND milestone = $2::jsonb', [
    bookingId,
    JSON.stringify(milestone),
  ]);
  if (same.rowCount) return;
  const id = await nextId(client, 'rem');
  await client.query(
    "INSERT INTO reminders (id, booking_id, milestone, send_at, email_status, text) VALUES ($1,$2,$3,$4,'Chờ gửi',$5)",
    [`rem-${id}`, bookingId, JSON.stringify(milestone), sendAt, text],
  );
}

export async function cancelReminders(client, bookingId) {
  await client.query(
    "UPDATE reminders SET email_status = 'Đã hủy' WHERE booking_id = $1 AND email_status = 'Chờ gửi'",
    [bookingId],
  );
}

export const publicReminder = (r) => ({
  id: r.id,
  bookingId: r.booking_id,
  milestone: r.milestone,
  sendAt: vnIso(r.send_at),
  channels: ['email', 'account'],
  emailStatus: r.email_status,
  sentAt: vnIso(r.sent_at),
  text: r.text,
});

let transport;
const smtpSend = (mail) => {
  transport ??= nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    ...(config.smtp.user ? { auth: { user: config.smtp.user, pass: config.smtp.pass } } : {}),
  });
  return transport.sendMail(mail);
};

// Sends every due reminder once. Each reminder is locked (SKIP LOCKED) and marked in the same transaction as its e-mail,
// so a second run, or two runs at once, never send it again. A failed send leaves it 'Chờ gửi' for the next run.
export async function runReminders({ send = smtpSend, log = () => {} } = {}) {
  let sent = 0;
  let failed = 0;
  const skip = []; // failed in this run: not retried until the next run
  for (;;) {
    const done = await tx(async (client) => {
      const {
        rows: [r],
      } = await client.query(
        `SELECT r.id, r.booking_id, r.milestone, r.text, u.email FROM reminders r
           JOIN bookings b ON b.id = r.booking_id JOIN users u ON u.id = b.customer_id
          WHERE r.email_status = 'Chờ gửi' AND r.send_at <= $1 AND b.status = 'Đã đặt lịch' AND NOT (r.id = ANY($2))
          ORDER BY r.send_at, r.id LIMIT 1 FOR UPDATE OF r SKIP LOCKED`,
        [config.appNow, skip],
      );
      if (!r) return true;
      const mail = {
        from: config.smtp.from,
        to: r.email,
        subject: `Nhắc lịch ${r.booking_id}: ${viDate(r.milestone.date)} ${r.milestone.start}`,
        text: r.text,
      };
      try {
        await send(mail);
      } catch (e) {
        failed += 1;
        skip.push(r.id);
        log(`${r.id} ${r.booking_id} -> ${r.email} lỗi: ${e.message}`);
        return false;
      }
      await client.query("UPDATE reminders SET email_status = 'Đã gửi', sent_at = now() WHERE id = $1", [r.id]);
      sent += 1;
      log(`${r.id} ${r.booking_id} -> ${r.email} Đã gửi`);
      return false;
    });
    if (done) break;
  }
  return { sent, failed };
}
