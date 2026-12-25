// 04-schedule.md — admin only. Every clash answer comes from services/schedule.js (R1).
import { Router } from 'express';
import { query, pool } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { notFound, throwIfInvalid } from '../middleware/errors.js';
import { isRealDate, isId } from '../middleware/check.js';
import { resources, validateSlot, pickSlot, busyOfDate, checkSlot } from '../services/schedule.js';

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

r.post('/schedule/check', async (req, res) => {
  need(req, ['admin']);
  const body = req.body ?? {};
  throwIfInvalid(validateSlot(body, await resources(pool)));
  const ex = body.excludeBookingId ?? null;
  if (ex !== null) {
    const found = isId(ex) && (await query('SELECT 1 FROM bookings WHERE id = $1', [ex])).rows.length;
    if (!found) throw notFound(`Không tìm thấy booking ${ex}.`);
  }
  res.json(await checkSlot(pool, pickSlot(body), ex));
});

export default r;
