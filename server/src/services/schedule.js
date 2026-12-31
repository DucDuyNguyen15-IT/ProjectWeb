// The one clash check shared by POST /api/schedule/check (04), proposals (03, R1),
// the deposit result (R4) and rescheduling (05, R7). Busy = fixed busy blocks + bookings "Đã đặt lịch".
// Every function takes a pg client (or the pool) so callers can run it inside their transaction.
import { isObject, isRealDate, isTime, toMinutes, toTime } from '../middleware/check.js';
import { today, vnIso } from './time.js';
import { config } from '../config.js';

// The hours the superadmin saved (10, G11), read each time so a change counts at once: {open, close} as "HH:mm".
export async function openingHours(db) {
  const { rows } = await db.query('SELECT open_time AS open, close_time AS close FROM settings WHERE id = 1');
  return rows[0];
}

export const startsInside = (hours, time) =>
  toMinutes(time) >= toMinutes(hours.open) && toMinutes(time) < toMinutes(hours.close);
export const outsideHours = (hours) => `Giờ phải trong giờ mở cửa ${hours.open}–${hours.close}.`;

// Staff and rooms of the studio: [{id, name, skill|null, kind}]
export async function resources(db) {
  const { rows } = await db.query(
    `SELECT s.id, u.name, s.skill, 'staff' AS kind, s.sort FROM staff s JOIN users u ON u.id = s.id
     UNION ALL SELECT id, name, NULL, 'room', sort + 1000 FROM rooms ORDER BY sort`,
  );
  return rows;
}

// Field messages for date/makeup/shoot (keys like "shoot.end"). futureOnly: date ≥ today of APP_NOW.
export function validateSlot(body, res, hours, { futureOnly = false } = {}) {
  const fields = {};
  const byId = (id) => res.find((r) => r.id === id);
  if (!isRealDate(body.date)) fields.date = 'Ngày phải có dạng YYYY-MM-DD.';
  else if (futureOnly && body.date < today()) fields.date = 'Ngày phải từ hôm nay trở đi.';

  const timeErr = (prefix, part, label) => {
    let ok = true;
    if (!isTime(part.start)) {
      fields[`${prefix}.start`] = `Nhập giờ bắt đầu ${label} (HH:mm).`;
      ok = false;
    } else if (!startsInside(hours, part.start)) {
      fields[`${prefix}.start`] = outsideHours(hours);
      ok = false;
    }
    if (!isTime(part.end)) {
      fields[`${prefix}.end`] = `Nhập giờ kết thúc ${label}.`;
      ok = false;
    } else if (ok && toMinutes(part.end) <= toMinutes(part.start)) {
      fields[`${prefix}.end`] = 'Giờ kết thúc phải sau giờ bắt đầu.';
      ok = false;
    } else if (toMinutes(part.end) > toMinutes(hours.close)) {
      fields[`${prefix}.end`] = `Giờ kết thúc không được sau ${hours.close}.`;
      ok = false;
    }
    return ok;
  };

  const { makeup, shoot } = body;
  let shootOk = false;
  if (!isObject(shoot)) fields.shoot = 'Nhập giờ chụp, thợ chụp và phòng.';
  else {
    shootOk = timeErr('shoot', shoot, 'buổi chụp');
    const st = byId(shoot.staffId);
    if (!st || st.kind !== 'staff') fields['shoot.staffId'] = 'Chọn thợ chụp.';
    else if (st.skill !== 'photo') fields['shoot.staffId'] = `${st.name} không chụp ảnh. Chọn thợ chụp.`;
    const room = byId(shoot.roomId);
    if (!room || room.kind !== 'room') fields['shoot.roomId'] = 'Phòng không tồn tại.';
  }
  if (makeup !== undefined && makeup !== null) {
    if (!isObject(makeup)) fields.makeup = 'Makeup phải là object hoặc null.';
    else {
      const ok = timeErr('makeup', makeup, 'makeup');
      if (ok && shootOk && toMinutes(makeup.end) > toMinutes(shoot.start))
        fields['makeup.end'] = 'Makeup phải xong trước giờ chụp.';
      const st = byId(makeup.staffId);
      if (!st || st.kind !== 'staff') fields['makeup.staffId'] = 'Chọn thợ makeup.';
      else if (st.skill !== 'makeup') fields['makeup.staffId'] = `${st.name} không làm makeup. Chọn thợ makeup.`;
    }
  }
  return fields;
}

// Only the fields the slot is made of, so unknown body fields never reach storage.
export const pickSlot = (b) => ({
  date: b.date,
  makeup: b.makeup ? { start: b.makeup.start, end: b.makeup.end, staffId: b.makeup.staffId } : null,
  shoot: { start: b.shoot.start, end: b.shoot.end, staffId: b.shoot.staffId, roomId: b.shoot.roomId },
});

// All busy blocks of one date, grouped by resource id: [{start,end,label,activity,bookingId?}]
export async function busyOfDate(db, date, excludeBookingId = null) {
  const map = new Map();
  const add = (rid, b) => {
    if (!map.has(rid)) map.set(rid, []);
    map.get(rid).push(b);
  };
  const fixed = await db.query(
    'SELECT resource_id, start_time, end_time, label, activity FROM busy_blocks WHERE date = $1',
    [date],
  );
  for (const r of fixed.rows)
    add(r.resource_id, { start: r.start_time, end: r.end_time, label: r.label, activity: r.activity });
  const bk = await db.query(
    `SELECT b.id, b.makeup, b.shoot, u.name FROM bookings b JOIN users u ON u.id = b.customer_id
     WHERE b.status = 'Đã đặt lịch' AND b.date = $1 AND ($2::text IS NULL OR b.id <> $2)`,
    [date, excludeBookingId],
  );
  for (const b of bk.rows) {
    const label = `${b.id} · ${b.name}`;
    if (b.makeup)
      add(b.makeup.staffId, {
        start: b.makeup.start,
        end: b.makeup.end,
        label,
        activity: `makeup cho booking ${b.id}`,
        bookingId: b.id,
      });
    add(b.shoot.staffId, {
      start: b.shoot.start,
      end: b.shoot.end,
      label,
      activity: `chụp booking ${b.id}`,
      bookingId: b.id,
    });
    add(b.shoot.roomId, {
      start: b.shoot.start,
      end: b.shoot.end,
      label,
      activity: `dùng cho booking ${b.id}`,
      bookingId: b.id,
    });
  }
  for (const list of map.values()) list.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  return map;
}

const overlaps = (s, e, b) => s < toMinutes(b.end) && toMinutes(b.start) < e;
const listVi = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} và ${names.at(-1)}`);

function parts(slot) {
  const list = [];
  if (slot.makeup) list.push([slot.makeup.staffId, slot.makeup.start, slot.makeup.end, 'makeup']);
  list.push([slot.shoot.staffId, slot.shoot.start, slot.shoot.end, 'chụp']);
  list.push([slot.shoot.roomId, slot.shoot.start, slot.shoot.end, 'chụp']);
  return list;
}

function findClashes(slot, busy, nameOf) {
  const clashes = [];
  for (const [rid, start, end, label] of parts(slot)) {
    const s = toMinutes(start),
      e = toMinutes(end);
    for (const b of busy.get(rid) || []) {
      if (!overlaps(s, e, b)) continue;
      const name = nameOf(rid);
      const os = toTime(Math.max(s, toMinutes(b.start))),
        oe = toTime(Math.min(e, toMinutes(b.end)));
      clashes.push({
        resourceId: rid,
        resourceName: name,
        busyStart: b.start,
        busyEnd: b.end,
        reason: `${name} đang ${b.activity || b.label} từ ${b.start} đến ${b.end}, trùng giờ ${label} ${os}–${oe}.`,
      });
    }
  }
  return clashes;
}

// Minutes until the payment pages that other customers have open, for a deposit on the same person or room, are over.
// 0 = nobody else is paying. This is about paying only: the slot is still held by a paid deposit and nothing else (R4).
export async function othersPaying(db, slot, booking, minutes) {
  const { rows } = await db.query(
    `SELECT b.date, b.makeup, b.shoot,
            LEAST($3, ceil(extract(epoch FROM p.created_at + make_interval(mins => $3) - now()) / 60)::int) AS left
       FROM bookings b JOIN payments p ON p.booking_id = b.id
      WHERE b.date = $1 AND b.status = 'Chờ cọc 30%' AND b.customer_id <> $2
        AND p.type = 'deposit' AND p.status = 'Chờ thanh toán' AND p.created_at > now() - make_interval(mins => $3)`,
    [slot.date, booking.customer_id, minutes],
  );
  const same = (other) =>
    parts(other).some(([id, start, end]) =>
      parts(slot).some(([rid, s, e]) => rid === id && overlaps(toMinutes(s), toMinutes(e), { start, end })),
    );
  return Math.max(0, ...rows.filter(same).map((r) => r.left));
}

// Free and at least 60 minutes after the busy block before it (rule for suggestions only, 04).
const freeWithBuffer = (busy, rid, s, e) =>
  (busy.get(rid) || []).every((b) => !overlaps(s, e, b) && (toMinutes(b.end) > s || s - toMinutes(b.end) >= 60));

// Who and where, for one start time: dm minutes of makeup (0 = none), then ds minutes of shooting. null when someone is missing.
// prefer: the makeup staff, photo staff and room to try first. isFree: with or without the 60-minute gap.
function placeAt(busy, res, start, { dm, ds, hours, prefer = {} }, isFree = freeWithBuffer) {
  const ids = (match, first) => {
    const all = res.filter(match).map((r) => r.id);
    return first ? [first, ...all.filter((id) => id !== first)] : all;
  };
  const ss = start + dm,
    se = ss + ds;
  if (start < toMinutes(hours.open) || se > toMinutes(hours.close)) return null;
  const m = dm ? ids((r) => r.skill === 'makeup', prefer.makeup).find((id) => isFree(busy, id, start, ss)) : null;
  const p = ids((r) => r.skill === 'photo', prefer.shoot).find((id) => isFree(busy, id, ss, se));
  const r = ids((x) => x.kind === 'room', prefer.room).find((id) => isFree(busy, id, ss, se));
  return m === undefined || !p || !r ? null : { start, ss, se, makeupStaff: m, shootStaff: p, room: r };
}

// Every full hour of a day at which the studio can start. Shared by the admin's suggestions and the customer's free times.
function freeStarts(busy, res, need) {
  const found = [];
  const first = Math.ceil(toMinutes(need.hours.open) / 60) * 60;
  for (let start = first; start < toMinutes(need.hours.close); start += 60) {
    const place = placeAt(busy, res, start, need);
    if (place) found.push(place);
  }
  return found;
}

// A place found above as {date, makeup, shoot} with names, the shape of a proposal.
function toSlot(date, res, { start, ss, se, makeupStaff: m, shootStaff: p, room: r }) {
  const nameOf = (id) => res.find((x) => x.id === id)?.name ?? id;
  return {
    date,
    makeup: m === null ? null : { start: toTime(start), end: toTime(ss), staffId: m, staffName: nameOf(m) },
    shoot: { start: toTime(ss), end: toTime(se), staffId: p, staffName: nameOf(p), roomId: r, roomName: nameOf(r) },
  };
}

// Staff and a room for the time a customer asked for: {available, slot}. Not available: slot = the nearest free time
// that day, or null. Every time GET /api/availability offers is available here.
export async function placeRequest(db, { date, time, makeupMinutes, shootMinutes }) {
  const res = await resources(db);
  const busy = await busyOfDate(db, date);
  const need = { dm: makeupMinutes, ds: shootMinutes, hours: await openingHours(db) };
  const wanted = toMinutes(time);
  const passed = (start) => date < today() || (date === today() && toTime(start) <= nowTime());
  const free = (b, id, s, e) => (b.get(id) || []).every((x) => !overlaps(s, e, x));
  const exact = passed(wanted) ? null : (placeAt(busy, res, wanted, need) ?? placeAt(busy, res, wanted, need, free));
  if (exact) return { available: true, slot: toSlot(date, res, exact) };
  const [nearest] = freeStarts(busy, res, need)
    .filter((x) => !passed(x.start))
    .sort((a, b) => Math.abs(a.start - wanted) - Math.abs(b.start - wanted) || a.start - b.start);
  return { available: false, slot: nearest ? toSlot(date, res, nearest) : null };
}

function suggest(slot, busy, res, hours) {
  const dm = slot.makeup ? toMinutes(slot.makeup.end) - toMinutes(slot.makeup.start) : 0;
  const ds = toMinutes(slot.shoot.end) - toMinutes(slot.shoot.start);
  const wanted = toMinutes(slot.makeup ? slot.makeup.start : slot.shoot.start);
  const prefer = { makeup: slot.makeup?.staffId, shoot: slot.shoot.staffId, room: slot.shoot.roomId };
  const found = freeStarts(busy, res, { dm, ds, hours, prefer }).map((x) => ({
    start: x.start,
    ...toSlot(slot.date, res, x),
  }));
  found.sort((a, b) => Math.abs(a.start - wanted) - Math.abs(b.start - wanted) || a.start - b.start);
  return found.slice(0, 2).map(({ start, ...s }, i, arr) => {
    const diff = (start - arr[0].start) / 60;
    return { ...s, label: i === 0 ? 'Gần nhất' : diff > 0 ? `Muộn hơn ${diff} giờ` : `Sớm hơn ${-diff} giờ` };
  });
}

const nowTime = () => vnIso(config.appNow).slice(11, 16); // "14:00"
const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const DAYS = [0, 1, 2, 3, 4, 5, 6];
// Monday of the week today is in.
export const thisMonday = () => addDays(today(), -((new Date(`${today()}T00:00:00Z`).getUTCDay() + 6) % 7));

// GET /api/schedule/week: the busy times of every staff member and room for 7 days from `start`.
export async function busyWeek(db, start) {
  const res = await resources(db);
  const days = [];
  for (const i of DAYS) {
    const date = addDays(start, i);
    const busy = await busyOfDate(db, date);
    days.push({
      date,
      rows: res.map((x) => ({
        resourceId: x.id,
        resourceName: x.name,
        kind: x.kind,
        busy: (busy.get(x.id) || []).map(({ start, end, label, bookingId = null }) => ({
          start,
          end,
          label,
          bookingId,
        })),
      })),
    });
  }
  return days;
}

// GET /api/availability: 7 days from `from`, each with the times a customer may ask for. No names, only times.
export async function freeDays(db, { from, makeupMinutes, shootMinutes }) {
  const res = await resources(db);
  const need = { dm: makeupMinutes, ds: shootMinutes, hours: await openingHours(db) };
  const now = nowTime();
  const days = [];
  for (const i of DAYS) {
    const date = addDays(from, i);
    const busy = await busyOfDate(db, date);
    const starts = freeStarts(busy, res, need).map((x) => toTime(x.start));
    days.push({ date, starts: date === today() ? starts.filter((t) => t > now) : starts });
  }
  return days;
}

// The answer of POST /api/schedule/check for a valid slot. excludeBookingId: the booking being moved (R7).
export async function checkSlot(db, slot, excludeBookingId = null) {
  const res = await resources(db);
  const nameOf = (id) => res.find((r) => r.id === id)?.name ?? id;
  const busy = await busyOfDate(db, slot.date, excludeBookingId);
  const clashes = findClashes(slot, busy, nameOf);
  const first = slot.makeup ? slot.makeup.start : slot.shoot.start;
  if (!clashes.length) {
    const names = [
      slot.makeup && nameOf(slot.makeup.staffId),
      nameOf(slot.shoot.staffId),
      nameOf(slot.shoot.roomId),
    ].filter(Boolean);
    return {
      available: true,
      summary: `${first}–${slot.shoot.end} còn trống: ${listVi(names)} đều rảnh.`,
      clashes: [],
      suggestions: [],
    };
  }
  const suggestions = suggest(slot, busy, res, await openingHours(db));
  let summary = `${first} bị trùng: ${clashes.map((c) => `${c.resourceName} đã có lịch ${c.busyStart}–${c.busyEnd}`).join(', ')}.`;
  if (!suggestions.length) summary += ' Ngày này không còn giờ trống phù hợp.';
  return { available: false, summary, clashes, suggestions };
}

// "Giờ trống gần nhất: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B."
export function suggestionText(result) {
  const s = result.suggestions[0];
  if (!s) return 'Ngày này không còn giờ trống phù hợp.';
  const parts = [];
  if (s.makeup) parts.push(`makeup ${s.makeup.start}–${s.makeup.end} với ${s.makeup.staffName}`);
  parts.push(`chụp ${s.shoot.start}–${s.shoot.end} với ${s.shoot.staffName} ở ${s.shoot.roomName}`);
  return `Giờ trống gần nhất: ${parts.join(', ')}.`;
}

// Slot with staff/room names, as proposals and bookings return it.
export async function namedSlot(db, slot) {
  const res = await resources(db);
  const nameOf = (id) => res.find((r) => r.id === id)?.name ?? id;
  return {
    makeup: slot.makeup ? { ...slot.makeup, staffName: nameOf(slot.makeup.staffId) } : null,
    shoot: { ...slot.shoot, staffName: nameOf(slot.shoot.staffId), roomName: nameOf(slot.shoot.roomId) },
  };
}

// Locks the schedule for the rest of the transaction, so two requests cannot both take the same free slot.
export const lockSchedule = (client) => client.query('SELECT pg_advisory_xact_lock(42)');
