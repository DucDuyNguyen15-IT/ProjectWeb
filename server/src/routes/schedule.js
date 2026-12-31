// 04-schedule.md — admin only, except GET /availability (customers) and GET /opening-hours (everyone). Every clash answer comes from services/schedule.js (R1).
import { Router } from 'express';
import { query, pool } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { notFound, throwIfInvalid } from '../middleware/errors.js';
import { isRealDate, isId } from '../middleware/check.js';
import { today } from '../services/time.js';
import {
  resources,
  openingHours,
  validateSlot,
  pickSlot,
  busyOfDate,
  busyWeek,
  thisMonday,
  checkSlot,
  freeDays,
} from '../services/schedule.js';

const r = Router();

r.get('/resources', async (req, res) => {
  need(req, ['admin']);
  const all = await resources(pool);
  res.json({
    staff: all.filter((x) => x.kind === 'staff').map(({ id, name, skill }) => ({ id, name, skill })),
    rooms: all.filter((x) => x.kind === 'room').map(({ id, name }) => ({ id, name })),
  });
});

r.get('/schedule', async (req, res) => {
  need(req, ['admin']);
  const { date } = req.query;
  throwIfInvalid(isRealDate(date) ? {} : { date: 'Chọn ngày (YYYY-MM-DD).' });
  const [all, busy] = [await resources(pool), await busyOfDate(pool, date)];
  res.json({
    date,
    rows: all.map((x) => ({
      resourceId: x.id,
      resourceName: x.name,
      kind: x.kind,
      busy: (busy.get(x.id) || []).map(({ start, end, label }) => ({ start, end, label })),
    })),
  });
});

r.get('/schedule/week', async (req, res) => {
  need(req, ['admin']);
  const { start = thisMonday() } = req.query;
  throwIfInvalid(isRealDate(start) ? {} : { start: 'Chọn ngày (YYYY-MM-DD).' });
  res.json({ start, today: today(), days: await busyWeek(pool, start) });
});

r.get('/opening-hours', async (req, res) => {
  res.json({ openingHours: await openingHours(pool) });
});

r.get('/availability', async (req, res) => {
  need(req, ['customer']);
  const { packageId, extraIds = '', from = today() } = req.query;
  const fields = {};
  const {
    rows: [pkg],
  } = await query('SELECT duration_minutes FROM packages WHERE id = $1', [String(packageId ?? '')]);
  if (!pkg) fields.packageId = 'Chọn gói chụp.';
  const ids = [...new Set(String(extraIds).split(',').filter(Boolean))];
  const { rows: extras } = await query('SELECT duration_minutes FROM extras WHERE id = ANY($1)', [ids]);
  if (extras.length !== ids.length) fields.extraIds = 'Có dịch vụ thêm không tồn tại.';
  if (!isRealDate(from)) fields.from = 'Ngày phải có dạng YYYY-MM-DD.';
  else if (from < today()) fields.from = 'Ngày phải từ hôm nay trở đi.';
  throwIfInvalid(fields);
  // An extra that takes time (makeup) comes before the shoot.
  const makeupMinutes = extras.reduce((sum, x) => sum + x.duration_minutes, 0);
  res.json({ days: await freeDays(pool, { from, makeupMinutes, shootMinutes: pkg.duration_minutes }) });
});

r.post('/schedule/check', async (req, res) => {
  need(req, ['admin']);
  const body = req.body ?? {};
  throwIfInvalid(validateSlot(body, await resources(pool), await openingHours(pool)));
  const ex = body.excludeBookingId ?? null;
  if (ex !== null) {
    const found = isId(ex) && (await query('SELECT 1 FROM bookings WHERE id = $1', [ex])).rows.length;
    if (!found) throw notFound(`Không tìm thấy booking ${ex}.`);
  }
  res.json(await checkSlot(pool, pickSlot(body), ex));
});

export default r;
