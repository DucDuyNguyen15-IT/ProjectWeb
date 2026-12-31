// 06-payments.md — VNPay sandbox. The booking moves only on a result whose signature and amount the server checked (R3, R4, R6, R8).
import { Router } from 'express';
import { pool, tx, nextId } from '../db/pool.js';
import { config } from '../config.js';
import { need } from '../middleware/auth.js';
import { forbidden, notFound, conflict, throwIfInvalid } from '../middleware/errors.js';
import { isId, isString } from '../middleware/check.js';
import { bookingChanged } from '../realtime.js';
import { checkSlot, lockSchedule, othersPaying } from '../services/schedule.js';
import { viDate, vnIso } from '../services/time.js';
import { loadBooking, bookingPayment, publicBooking, onDepositPaid } from '../services/bookings.js';
import { planReminders } from '../services/reminders.js';
import { depositMail, sendDepositMail } from '../services/mail.js';
import { payUrl, verify, PAY_MINUTES } from '../services/vnpay.js';
import { vnd } from '../services/money.js';

const r = Router();

const publicPayment = (p) => ({
  id: p.id,
  bookingId: p.booking_id,
  type: p.type,
  amount: p.amount,
  status: p.status,
  failureReason: p.failure_reason,
  gatewayRef: p.gateway_ref,
  gatewayTransactionNo: p.gateway_transaction_no,
  createdAt: vnIso(p.created_at),
  processedAt: vnIso(p.processed_at),
});
const answer = async (db, p, user) => ({
  payment: publicPayment(p),
  booking: bookingPayment(await loadBooking(db, p.booking_id, user)),
});
const clientIp = (req) => {
  const ip = (req.ip || '').replace(/^::ffff:/, '');
  return ip === '::1' || !ip ? '127.0.0.1' : ip;
};

r.post('/bookings/:id/payments', async (req, res) => {
  need(req, ['customer'], 'Chỉ khách hàng mới thanh toán được.');
  res.status(201);
  const out = await tx(async (db) => {
    // Before the row lock, same order as the result below: a deposit being applied right now is waited for.
    if (req.body.type === 'deposit') await lockSchedule(db);
    const b = await loadBooking(db, req.params.id, req.user, { forUpdate: true });
    if (!b.can_view) throw forbidden('Bạn không có quyền thanh toán booking này.');
    const { type, exclusive } = req.body;
    const fields = {};
    if (!['deposit', 'remaining'].includes(type)) fields.type = 'Loại thanh toán phải là deposit hoặc remaining.';
    if (exclusive !== undefined && typeof exclusive !== 'boolean')
      fields.exclusive = 'exclusive phải là true hoặc false.';
    throwIfInvalid(fields);

    if (type === 'deposit' && b.status !== 'Chờ cọc 30%') {
      throw conflict(
        b.status === 'Đã đặt lịch'
          ? `Booking ${b.id} đã cọc 30%.`
          : `Booking ${b.id} đã ${b.status === 'Đã hủy' ? 'hủy' : 'hoàn thành'}, không thanh toán được.`,
      );
    }
    if (type === 'deposit' && b.held_amount > 0)
      throw conflict(
        `Studio đã nhận ${vnd(b.held_amount)} của booking ${b.id} và sẽ đổi sang giờ còn trống. Bạn không cần trả cọc lần nữa.`,
      );
    const slot = { date: b.date, makeup: b.makeup, shoot: b.shoot };
    if (type === 'deposit') {
      // Nobody is sent to pay for a time that is gone. It holds nothing: the result is checked again (R4).
      if (!(await checkSlot(db, slot, b.id)).available)
        throw conflict(
          `Giờ ${(b.makeup ?? b.shoot).start}–${b.shoot.end} ngày ${viDate(b.date)} đã có khách khác giữ. Bạn chưa bị trừ tiền. Nhắn studio để đổi sang giờ khác.`,
        );
    }
    if (type === 'remaining') {
      if (b.status === 'Chờ cọc 30%') throw conflict(`Booking ${b.id} chưa cọc 30%, chưa trả được phần còn lại.`);
      if (b.status !== 'Đã đặt lịch')
        throw conflict(`Booking ${b.id} đã ${b.status === 'Đã hủy' ? 'hủy' : 'hoàn thành'}, không thanh toán được.`);
      if (b.paid_amount >= b.price) throw conflict(`Booking ${b.id} đã thanh toán đủ.`);
      const shot = (
        await db.query("SELECT 1 FROM jobs WHERE booking_id = $1 AND task = 'photo' AND status = 'Đã xong'", [b.id])
      ).rows.length;
      if (!shot) throw conflict(`Buổi chụp của booking ${b.id} chưa xong, chưa trả được phần còn lại.`);
      if (!b.selected_photo_ids.length)
        throw conflict(`Chọn ảnh muốn chỉnh của booking ${b.id} trước khi trả phần còn lại.`);
    }

    const amount = type === 'deposit' ? b.deposit : b.remaining;
    const orderInfo = type === 'deposit' ? `Thanh toan coc 30% ${b.id}` : `Thanh toan phan con lai ${b.id}`;
    const open = (p) => ({
      payment: publicPayment(p),
      redirectUrl: payUrl({ amount, txnRef: p.gateway_ref, orderInfo, ip: clientIp(req), createdAt: p.created_at }),
    });

    // One payer at a time, from this button to the result. The locks above make simultaneous presses wait in line.
    if (exclusive) {
      // The same booking in a second tab: the same transaction, which VNPay takes money for only once.
      const { rows } = await db.query(
        `SELECT * FROM payments WHERE booking_id = $1 AND type = $2 AND amount = $3 AND status = 'Chờ thanh toán'
            AND created_at > now() - make_interval(mins => $4) ORDER BY created_at DESC LIMIT 1`,
        [b.id, type, amount, PAY_MINUTES],
      );
      if (rows[0]) {
        res.status(200);
        return open(rows[0]);
      }
      const wait = type === 'deposit' ? await othersPaying(db, slot, b, PAY_MINUTES) : 0;
      if (wait)
        throw conflict(
          `Có khách khác đang thanh toán giờ này. Nếu họ không trả xong, bạn thử lại được sau ${wait} phút. Bạn chưa bị trừ tiền.`,
        );
    }

    const id = `pay-${await nextId(db, 'pay')}`;
    const ref = `${id}-${Math.floor(Date.now() / 1000)}`; // unique across re-seeds: VNPay refuses a used vnp_TxnRef
    const {
      rows: [p],
    } = await db.query(
      `INSERT INTO payments (id, booking_id, type, amount, status, gateway_ref, created_at)
      VALUES ($1,$2,$3,$4,'Chờ thanh toán',$5,now()) RETURNING *`,
      [id, b.id, type, amount, ref],
    );
    return open(p);
  });
  res.json(out);
});

r.get('/payments/:id', async (req, res) => {
  const msg = 'Bạn không có quyền xem giao dịch này.';
  need(req, ['customer'], msg);
  const p = isId(req.params.id) && (await pool.query('SELECT * FROM payments WHERE id = $1', [req.params.id])).rows[0];
  if (!p)
    throw notFound(isId(req.params.id) ? `Không tìm thấy giao dịch ${req.params.id}.` : 'Không tìm thấy giao dịch.');
  const b = await loadBooking(pool, p.booking_id, req.user);
  if (!b.can_view) throw forbidden(msg);
  res.json({ payment: publicPayment(p), booking: bookingPayment(b) });
});

const REQUIRED = {
  vnp_TxnRef: ['Thiếu mã giao dịch.', (v) => v.length <= 100, 'Mã giao dịch tối đa 100 ký tự.'],
  vnp_Amount: ['Thiếu số tiền.', (v) => /^\d{1,15}$/.test(v), 'Số tiền chỉ gồm chữ số.'],
  vnp_ResponseCode: ['Thiếu mã phản hồi.', (v) => /^\d{2}$/.test(v), 'Mã phản hồi gồm 2 chữ số.'],
  vnp_TransactionStatus: [
    'Thiếu trạng thái giao dịch.',
    (v) => /^\d{2}$/.test(v),
    'Trạng thái giao dịch gồm 2 chữ số.',
  ],
  vnp_SecureHash: ['Thiếu chữ ký.', () => true, ''],
};
const BAD_SIG = 'Chữ ký VNPay không hợp lệ. Kết quả thanh toán không được ghi nhận.';
const CODES = {
  '07': 'giao dịch bị nghi ngờ gian lận',
  '09': 'thẻ chưa đăng ký Internet Banking',
  10: 'xác thực thẻ sai quá 3 lần',
  11: 'hết thời gian chờ thanh toán',
  12: 'thẻ bị khóa',
  13: 'sai mật khẩu xác thực (OTP)',
  24: 'khách hủy giao dịch',
  51: 'tài khoản không đủ số dư',
  65: 'vượt hạn mức giao dịch trong ngày',
  75: 'ngân hàng đang bảo trì',
  79: 'nhập sai mật khẩu thanh toán quá số lần quy định',
};

r.post('/payments/vnpay-return', async (req, res) => {
  need(req, ['customer'], 'Chỉ khách hàng mới gửi được kết quả thanh toán.');
  // Only vnp_* params, and only strings, reach the signature check.
  const params = {};
  const fields = {};
  for (const [k, v] of Object.entries(req.body)) {
    if (!k.startsWith('vnp_')) continue;
    if (isString(v)) params[k] = v;
    else fields[k] = 'Tham số VNPay phải là chuỗi.';
  }
  for (const [k, [missing, ok, bad]] of Object.entries(REQUIRED)) {
    if (fields[k]) continue;
    if (!params[k]) fields[k] = missing;
    else if (!ok(params[k])) fields[k] = bad;
  }
  throwIfInvalid(fields);
  if (!verify(params)) throwIfInvalid({ vnp_SecureHash: BAD_SIG }); // nothing unsigned is trusted, no payment looked up

  let changed = false; // a replayed result changes nothing
  let mail = null; // set only when this request is the one that applied the deposit
  const out = await tx(async (db) => {
    await lockSchedule(db); // before the row lock, same order as PATCH and cancel
    const p = (await db.query('SELECT * FROM payments WHERE gateway_ref = $1 FOR UPDATE', [params.vnp_TxnRef])).rows[0];
    if (!p) throw notFound(`Không tìm thấy giao dịch ${params.vnp_TxnRef}.`);
    const b = await loadBooking(db, p.booking_id, req.user, { forUpdate: true });
    if (!b.can_view) throw forbidden('Bạn không có quyền với giao dịch này.');
    const bad = {};
    if (params.vnp_Amount !== String(p.amount * 100)) bad.vnp_Amount = 'Số tiền không khớp với giao dịch.';
    if (params.vnp_TmnCode !== config.vnp.tmnCode) bad.vnp_TmnCode = 'Mã website VNPay không khớp.';
    throwIfInvalid(bad);

    const key = `${params.vnp_ResponseCode}:${params.vnp_TransactionStatus}:${params.vnp_TransactionNo ?? ''}`;
    if (p.status !== 'Chờ thanh toán') {
      if (p.result_key === key) return answer(db, p, req.user); // replay: same answer, applied once
      throw conflict(`Giao dịch ${p.id} đã có kết quả khác.`);
    }

    const keep =
      p.type === 'deposit' ? 'Booking vẫn chờ cọc 30%, chưa giữ lịch.' : 'Phần còn lại vẫn chưa được thanh toán.';
    let failure = null;
    if (params.vnp_ResponseCode !== '00' || params.vnp_TransactionStatus !== '00') {
      const code = params.vnp_ResponseCode !== '00' ? params.vnp_ResponseCode : params.vnp_TransactionStatus;
      failure = `VNPay trả mã ${code}: ${CODES[code] ?? 'giao dịch không thành công'}. ${keep}`;
    } else if (p.type === 'deposit') {
      if (b.status === 'Đã hủy') failure = `Booking ${b.id} đã bị hủy, không giữ lịch được.`;
      else if (b.status !== 'Chờ cọc 30%') failure = `Booking ${b.id} không còn chờ cọc.`;
      else {
        const slot = { date: b.date, makeup: b.makeup, shoot: b.shoot };
        const result = await checkSlot(db, slot, b.id); // R4: someone may have deposited on these people or room meanwhile
        if (!result.available) {
          failure = `Lịch không còn trống: ${result.clashes.map((x) => `${x.resourceName} đã có lịch ${x.busyStart}–${x.busyEnd}`).join(', ')} ngày ${viDate(b.date)}. ${keep} Studio sẽ liên hệ để đổi giờ, bạn không cần trả cọc lần nữa.`;
        } else {
          await db.query("UPDATE bookings SET status = 'Đã đặt lịch', paid_amount = paid_amount + $2 WHERE id = $1", [
            b.id,
            p.amount,
          ]);
          await onDepositPaid(db, { ...b, status: 'Đã đặt lịch' });
          await planReminders(db, b.id);
          const { email } = (await db.query('SELECT email FROM users WHERE id = $1', [b.customer_id])).rows[0];
          mail = depositMail(await publicBooking(db, b), email);
        }
      }
    } else if (b.status !== 'Đã đặt lịch' || b.paid_amount >= b.price) {
      failure = `Booking ${b.id} không còn cần thanh toán phần còn lại.`;
    } else {
      await db.query('UPDATE bookings SET paid_amount = price WHERE id = $1', [b.id]);
    }

    if (failure && key.startsWith('00:00:')) failure += ` Studio đã nhận ${vnd(p.amount)} của bạn.`;
    const {
      rows: [done],
    } = await db.query(
      `UPDATE payments SET status = $2, failure_reason = $3, gateway_transaction_no = $4, result_key = $5, processed_at = now()
      WHERE id = $1 RETURNING *`,
      [p.id, failure ? 'Thất bại' : 'Thành công', failure, params.vnp_TransactionNo ?? null, key],
    );
    changed = true;
    return answer(db, done, req.user);
  });
  if (changed) bookingChanged(out.booking.id);
  // Committed. Not awaited: the customer's answer does not wait for the e-mail.
  if (mail) sendDepositMail(mail, out.booking.id, out.payment.gatewayRef);
  res.json(out);
});

export default r;
