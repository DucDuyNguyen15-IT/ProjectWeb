// 07-reminders.md — the signed-in customer's reminders, latest sendAt first.
import { Router } from 'express';
import { query } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { publicReminder } from '../services/reminders.js';

const r = Router();

r.get('/reminders', async (req, res) => {
  const user = need(req, ['customer'], 'Chỉ khách hàng mới xem được nhắc lịch.');
  const { rows } = await query(
    'SELECT r.* FROM reminders r JOIN bookings b ON b.id = r.booking_id WHERE b.customer_id = $1 ORDER BY r.send_at DESC, r.id DESC',
    [user.id],
  );
  res.json({ reminders: rows.map(publicReminder) });
});

export default r;
