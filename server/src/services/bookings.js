// Booking lifecycle shared by routes/bookings.js and routes/payments.js (05, 06, 08):
// the public `booking` shape, loading with the caller's rights computed in SQL, and the jobs that follow a deposit or a move.
import { notFound } from '../middleware/errors.js';
import { isId } from '../middleware/check.js';
import { nextId } from '../db/pool.js';
import { paymentStatus, pricing } from './money.js';
import { resources } from './schedule.js';
import { vnIso } from './time.js';

export const BOOKING_STATUSES = ['Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];

// $1 = caller id, $2 = caller role. can_view: customer → own booking; staff → makeup or shoot staff; admin → all.
// held_amount: money VNPay confirmed ('00') that could not be applied to the booking (06). link_locked: the customer still owes.
const HELD = "p.booking_id = b.id AND p.status = 'Thất bại' AND p.result_key LIKE '00:00:%'";
const SELECT = `SELECT b.*, (SELECT coalesce(sum(p.amount), 0)::int FROM payments p WHERE ${HELD}) AS held_amount,
    ($2 = 'customer' AND b.paid_amount < b.price) AS link_locked, u.name AS customer_name, u.phone AS customer_phone,
    s.id AS service_id, s.name AS service_name,
    ($2 = 'admin' OR ($2 = 'customer' AND b.customer_id = $1)
      OR ($2 = 'staff' AND ($1 = b.makeup->>'staffId' OR $1 = b.shoot->>'staffId'))) AS can_view
  FROM bookings b JOIN users u ON u.id = b.customer_id JOIN packages p ON p.id = b.package_id JOIN services s ON s.id = p.service_id`;

// A new booking waiting for its 30% (R3: the money comes from the package row). slot: ids only (pickSlot). Returns its id.
export async function insertBooking(db, b) {
  const { pkg, slot } = b;
  const m = pricing(pkg.price, b.quantity);
  const id = `GS-${await nextId(db, 'GS')}`;
  await db.query(
    `INSERT INTO bookings (id, status, customer_id, conversation_id, proposal_id, package_id, shoot_type, quantity, date,
      makeup, shoot, extras, price, deposit, remaining, paid_amount, note, created_at,
      package_name, duration_minutes, edited_photos) VALUES ($1,'Chờ cọc 30%',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,0,$15,now(),$16,$17,$18)`,
    [
      id,
      b.customerId,
      b.conversationId,
      b.proposalId,
      pkg.id,
      b.shootType,
      b.quantity,
      slot.date,
      slot.makeup && JSON.stringify(slot.makeup),
      JSON.stringify(slot.shoot),
      JSON.stringify(b.extras),
      m.price,
      m.deposit,
      m.remaining,
      b.note,
      pkg.name,
      pkg.duration_minutes,
      pkg.edited_photos,
    ],
  );
  return id;
}

// One booking row (404 when missing). forUpdate locks it for the rest of the caller's transaction.
export async function loadBooking(db, id, user, { forUpdate = false } = {}) {
  if (!isId(id)) throw notFound('Không tìm thấy booking.');
  const { rows } = await db.query(`${SELECT} WHERE b.id = $3${forUpdate ? ' FOR UPDATE OF b' : ''}`, [
    user.id,
    user.role,
    id,
  ]);
  if (!rows[0]) throw notFound(`Không tìm thấy booking ${id}.`);
  return rows[0];
}

// Rows the caller may see, latest shoot date first. status comes from BOOKING_STATUSES only.
export async function listBookings(db, user, status = null) {
  const { rows } = await db.query(
    `SELECT * FROM (${SELECT}) x WHERE can_view AND ($3::text IS NULL OR status = $3) ORDER BY date DESC, id DESC`,
    [user.id, user.role, status],
  );
  return rows;
}

const namer = async (db) => {
  const res = await resources(db);
  return (id) => res.find((r) => r.id === id)?.name ?? id;
};

function shape(b, nameOf) {
  const m = b.makeup,
    s = b.shoot;
  return {
    id: b.id,
    status: b.status,
    customer: { id: b.customer_id, name: b.customer_name, phone: b.customer_phone },
    conversationId: b.conversation_id,
    proposalId: b.proposal_id,
    service: { id: b.service_id, name: b.service_name },
    package: {
      id: b.package_id,
      name: b.package_name,
      durationMinutes: b.duration_minutes,
      editedPhotos: b.edited_photos,
    },
    shootType: b.shoot_type,
    quantity: b.quantity,
    date: b.date,
    makeup: m ? { start: m.start, end: m.end, staffId: m.staffId, staffName: nameOf(m.staffId) } : null,
    shoot: {
      start: s.start,
      end: s.end,
      staffId: s.staffId,
      staffName: nameOf(s.staffId),
      roomId: s.roomId,
      roomName: nameOf(s.roomId),
    },
    extras: b.extras,
    price: b.price,
    deposit: b.deposit,
    remaining: b.remaining,
    paidAmount: b.paid_amount,
    paymentStatus: paymentStatus(b.paid_amount, b.price),
    heldAmount: b.held_amount,
    finalLink: b.link_locked ? null : b.final_link,
    finalLinkReady: b.final_link !== null,
    note: b.note,
    cancelReason: b.cancel_reason,
    createdAt: vnIso(b.created_at),
  };
}

// The `booking` object of 05-bookings.md, for one row or many.
export async function publicBooking(db, row) {
  return shape(row, await namer(db));
}
export async function publicBookings(db, rows) {
  const nameOf = await namer(db);
  return rows.map((b) => shape(b, nameOf));
}

// The `bookingPayment` object of 06-payments.md.
export const bookingPayment = (b) => ({
  id: b.id,
  status: b.status,
  paidAmount: b.paid_amount,
  paymentStatus: paymentStatus(b.paid_amount, b.price),
  heldAmount: b.held_amount,
});

// The makeup and photo jobs a booked slot gives (08). Edit jobs are given by the studio after the shoot, not here.
async function slotJobs(db, b) {
  const nameOf = await namer(db);
  const jobs = [];
  if (b.makeup)
    jobs.push({
      staffId: b.makeup.staffId,
      task: 'makeup',
      title: `Makeup cho ${b.customer_name}`,
      date: b.date,
      start: b.makeup.start,
      end: b.makeup.end,
      place: 'Khu makeup',
    });
  jobs.push({
    staffId: b.shoot.staffId,
    task: 'photo',
    title: `Chụp ${b.shoot_type} cho ${b.customer_name}`,
    date: b.date,
    start: b.shoot.start,
    end: b.shoot.end,
    place: nameOf(b.shoot.roomId),
  });
  return jobs;
}

async function insertJob(client, bookingId, j) {
  const id = `job-${await nextId(client, 'job')}`;
  await client.query('INSERT INTO jobs VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now())', [
    id,
    bookingId,
    j.staffId,
    j.task,
    j.title,
    j.date,
    j.start,
    j.end,
    j.place,
    'Chưa bắt đầu',
  ]);
}

// Deposit confirmed: give the makeup and photo jobs.
export async function onDepositPaid(client, b) {
  for (const j of await slotJobs(client, b)) await insertJob(client, b.id, j);
}

// A booking waiting for its deposit moved to a free time: the deposit the studio already holds books it (06).
export async function useHeldDeposit(client, b) {
  const { rows } = await client.query(
    `UPDATE payments SET status = 'Thành công', failure_reason = NULL WHERE id = (
       SELECT p.id FROM payments p JOIN bookings b ON ${HELD} WHERE b.id = $1 AND p.type = 'deposit' ORDER BY p.created_at LIMIT 1)
     RETURNING amount`,
    [b.id],
  );
  if (!rows[0]) return false;
  await client.query("UPDATE bookings SET status = 'Đã đặt lịch', paid_amount = paid_amount + $2 WHERE id = $1", [
    b.id,
    rows[0].amount,
  ]);
  return true;
}

// Moved: the makeup/photo jobs follow the new time, staff and room (status kept). b = the row with the new slot.
export async function onRescheduled(client, b) {
  const wanted = await slotJobs(client, b);
  for (const task of ['makeup', 'photo']) {
    const next = wanted.find((j) => j.task === task);
    const {
      rows: [existing],
    } = await client.query('SELECT id FROM jobs WHERE booking_id = $1 AND task = $2', [b.id, task]);
    if (existing && next) {
      await client.query(
        'UPDATE jobs SET staff_id=$2, title=$3, date=$4, start_time=$5, end_time=$6, place=$7, updated_at=now() WHERE id=$1',
        [existing.id, next.staffId, next.title, next.date, next.start, next.end, next.place],
      );
    } else if (existing) await client.query('DELETE FROM jobs WHERE id = $1', [existing.id]);
    else if (next && b.status === 'Đã đặt lịch') await insertJob(client, b.id, next);
  }
}
