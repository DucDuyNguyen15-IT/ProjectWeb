// 03-conversations.md. Check order: 401 → 403 (role) → 404 → 403 (not yours) → 400 → 409.
import { Router } from 'express';
import { query, pool, tx, nextId } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { forbidden, notFound, conflict, throwIfInvalid } from '../middleware/errors.js';
import { isString, isId, isRealDate, isTime, toMinutes } from '../middleware/check.js';
import { conversationChanged } from '../realtime.js';
import { vnIso, viDate, today } from '../services/time.js';
import {
  resources,
  validateSlot,
  pickSlot,
  checkSlot,
  suggestionText,
  namedSlot,
  lockSchedule,
  placeRequest,
} from '../services/schedule.js';
import { insertBooking, loadBooking, publicBooking } from '../services/bookings.js';

const r = Router();
const STATUSES = ['Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành'];
const OPEN = toMinutes('08:00');
const CLOSE = toMinutes('20:00');

const MSG_SQL = `SELECT m.id, m.conversation_id, m.type, m.text, m.sent_at, m.request_details, m.proposal_id,
  u.id AS sender_id, u.name AS sender_name, u.role AS sender_role
  FROM messages m JOIN users u ON u.id = m.sender_id`;

const toMessage = (m) => ({
  id: m.id,
  type: m.type,
  sender: { id: m.sender_id, name: m.sender_name, role: m.sender_role },
  text: m.text,
  sentAt: vnIso(m.sent_at),
  requestDetails: m.request_details ?? null,
  proposalId: m.proposal_id ?? null,
});
const toProposal = (p) => ({
  id: p.id,
  date: p.date,
  makeup: p.makeup,
  shoot: p.shoot,
  status: p.status,
  createdAt: vnIso(p.created_at),
  bookingId: p.booking_id ?? null,
});

// 404 for an unknown id, then 403 when a customer opens someone else's conversation.
async function findConversation(db, req, id, message = 'Bạn không có quyền xem hội thoại này.', lock = '') {
  const c = isId(id)
    ? (
        await db.query(
          `SELECT c.id, c.customer_id, c.status, c.topic, u.name AS customer_name FROM conversations c
     JOIN users u ON u.id = c.customer_id WHERE c.id = $1 ${lock}`,
          [id],
        )
      ).rows[0]
    : null;
  if (!c) throw notFound('Không tìm thấy hội thoại.');
  if (req.user.role === 'customer' && c.customer_id !== req.user.id) throw forbidden(message);
  return c;
}

async function addMessage(
  db,
  convId,
  user,
  { type = 'text', text, requestDetails = null, proposalId = null, sentAt = new Date() },
) {
  const id = `m-${await nextId(db, 'm')}`;
  await db.query(
    'INSERT INTO messages (id, conversation_id, type, sender_id, text, sent_at, request_details, proposal_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [id, convId, type, user.id, text, sentAt, requestDetails && JSON.stringify(requestDetails), proposalId],
  );
  return {
    id,
    type,
    sender: { id: user.id, name: user.name, role: user.role },
    text,
    sentAt: vnIso(sentAt),
    requestDetails,
    proposalId,
  };
}

// Stores a proposal and the message that shows it in the chat. named: a slot with staff and room names.
async function propose(db, convId, user, named, date, status) {
  const id = `p-${await nextId(db, 'p')}`;
  const createdAt = new Date();
  await db.query(
    'INSERT INTO proposals (id, conversation_id, date, makeup, shoot, status, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [id, convId, date, named.makeup && JSON.stringify(named.makeup), JSON.stringify(named.shoot), status, createdAt],
  );
  const parts = [
    named.makeup && `makeup ${named.makeup.start}–${named.makeup.end} với ${named.makeup.staffName}`,
    `chụp ${named.shoot.start}–${named.shoot.end} với ${named.shoot.staffName} ở ${named.shoot.roomName}`,
  ].filter(Boolean);
  const title = status === 'Đã đồng ý' ? 'Studio xác nhận lịch' : 'Đề xuất lịch';
  const message = await addMessage(db, convId, user, {
    type: 'proposal',
    text: `${title} ${viDate(date)}: ${parts.join(', ')}.`,
    proposalId: id,
    sentAt: createdAt,
  });
  return {
    proposal: toProposal({ id, date, makeup: named.makeup, shoot: named.shoot, status, created_at: createdAt }),
    message,
  };
}

// The newest request still waiting for the studio (03, pending-request), with staff and a room for the time it asks for.
async function pendingRequest(db, c) {
  if (c.status === 'Đã chốt lịch' || c.status === 'Hoàn thành') return null;
  const {
    rows: [m],
  } = await db.query(
    "SELECT id, type, request_details AS d FROM messages WHERE conversation_id = $1 AND type IN ('request', 'proposal') ORDER BY seq DESC LIMIT 1",
    [c.id],
  );
  if (m?.type !== 'request') return null;
  const { d } = m;
  const {
    rows: [service],
  } = await db.query('SELECT name, price_unit FROM services WHERE id = $1', [d.serviceId]);
  const {
    rows: [pkg],
  } = await db.query('SELECT * FROM packages WHERE id = $1', [d.packageId]);
  const { rows: extras } = await db.query(
    'SELECT id, name, duration_minutes FROM extras WHERE id = ANY($1) ORDER BY sort',
    [d.extraIds],
  );
  // An extra that takes time (makeup) comes before the shoot, as in GET /api/availability.
  const makeupMinutes = extras.reduce((sum, x) => sum + x.duration_minutes, 0);
  const { available, slot } = pkg
    ? await placeRequest(db, {
        date: d.preferredDate,
        time: d.preferredTime,
        makeupMinutes,
        shootMinutes: pkg.duration_minutes,
      })
    : { available: false, slot: null };
  const when = `${d.preferredTime} ngày ${viDate(d.preferredDate)}`;
  const reason = available ? null : pkg ? `${when} không còn đủ thợ và phòng trống.` : 'Khách chưa chọn gói chụp.';
  return { messageId: m.id, details: d, service, pkg, extras, available, reason, slot };
}

r.get('/conversations', async (req, res) => {
  const user = need(req, ['customer', 'admin']);
  const { status } = req.query;
  if (status !== undefined)
    throwIfInvalid(
      STATUSES.includes(status)
        ? {}
        : { status: 'Trạng thái phải là Chưa trả lời, Đang tư vấn, Đã chốt lịch hoặc Hoàn thành.' },
    );
  const own = user.role === 'customer' ? user.id : null;
  const { rows: convs } = await query(
    `SELECT c.id, c.customer_id, c.status, u.name AS customer_name, u.created_at FROM conversations c JOIN users u ON u.id = c.customer_id
     WHERE ($1::text IS NULL OR c.customer_id = $1) AND ($2::text IS NULL OR c.status = $2)`,
    [own, status ?? null],
  );
  const { rows: msgs } = await query(`${MSG_SQL} WHERE m.conversation_id = ANY($1) ORDER BY m.seq`, [
    convs.map((c) => c.id),
  ]);
  // Messages of the other side sent after the caller's side last wrote.
  const mine = (m) => (user.role === 'customer' ? m.sender_role === 'customer' : m.sender_role !== 'customer');
  const conversations = convs
    .flatMap((c) => {
      const list = msgs.filter((m) => m.conversation_id === c.id);
      const last = list.at(-1);
      if (!last && !own) return []; // the studio sees a conversation from its first message on
      let unread = 0;
      for (const m of list) unread = mine(m) ? 0 : unread + 1;
      const at = last?.sent_at ?? c.created_at;
      return [
        {
          id: c.id,
          customer: { id: c.customer_id, name: c.customer_name },
          status: c.status,
          lastMessage: last ? { text: last.text, sentAt: vnIso(at) } : null,
          unread,
          updatedAt: vnIso(at),
          at,
        },
      ];
    })
    .sort((a, b) => b.at - a.at)
    .map(({ at, ...s }) => s);
  res.json({ conversations });
});

r.get('/conversations/:id', async (req, res) => {
  need(req, ['customer', 'admin']);
  const c = await findConversation(pool, req, req.params.id);
  const { rows: msgs } = await query(`${MSG_SQL} WHERE m.conversation_id = $1 ORDER BY m.seq`, [c.id]);
  const { rows: props } = await query(
    `SELECT p.*, b.id AS booking_id FROM proposals p LEFT JOIN bookings b ON b.proposal_id = p.id
     WHERE p.conversation_id = $1 ORDER BY p.created_at, length(p.id), p.id`,
    [c.id],
  );
  res.json({
    conversation: {
      id: c.id,
      customer: { id: c.customer_id, name: c.customer_name },
      status: c.status,
      topic: c.topic,
      messages: msgs.map(toMessage),
      proposals: props.map(toProposal),
    },
  });
});

r.get('/conversations/:id/pending-request', async (req, res) => {
  need(req, ['admin'], 'Chỉ admin mới xem được yêu cầu đang chờ.');
  const p = await pendingRequest(pool, await findConversation(pool, req, req.params.id));
  res.json({
    pending: p && {
      messageId: p.messageId,
      package: p.pkg ? { id: p.pkg.id, name: p.pkg.name, price: p.pkg.price } : null,
      priceUnit: p.service.price_unit,
      available: p.available,
      reason: p.reason,
      slot: p.slot,
    },
  });
});

r.post('/conversations/:id/messages', async (req, res) => {
  const user = need(req, ['customer', 'admin']);
  const message = await tx(async (db) => {
    const c = await findConversation(
      db,
      req,
      req.params.id,
      'Bạn không có quyền gửi tin vào hội thoại này.',
      'FOR UPDATE OF c',
    );
    const text = isString(req.body?.text) ? req.body.text.trim() : '';
    if (!text) throwIfInvalid({ text: 'Nhập nội dung tin nhắn.' });
    if (text.length > 1000) throwIfInvalid({ text: 'Tin nhắn tối đa 1000 ký tự.' });
    if (user.role === 'admin' && c.status === 'Chưa trả lời')
      await db.query("UPDATE conversations SET status = 'Đang tư vấn' WHERE id = $1", [c.id]);
    return addMessage(db, c.id, user, { text });
  });
  conversationChanged(req.params.id);
  res.status(201).json({ message });
});

r.post('/conversations/:id/requests', async (req, res) => {
  const user = need(req, ['customer'], 'Chỉ khách hàng mới gửi được yêu cầu đặt lịch.');
  const message = await tx(async (db) => {
    const c = await findConversation(db, req, req.params.id, 'Bạn không có quyền gửi yêu cầu vào hội thoại này.');
    const b = req.body ?? {};
    const fields = {};
    const service = isString(b.serviceId)
      ? (await db.query('SELECT id, name FROM services WHERE id = $1', [b.serviceId])).rows[0]
      : null;
    if (!b.serviceId) fields.serviceId = 'Chọn dịch vụ.';
    else if (!service) fields.serviceId = 'Không có dịch vụ này.';
    const pkgGiven = b.packageId !== undefined && b.packageId !== null && b.packageId !== '';
    let pkg = null;
    if (service && pkgGiven) {
      pkg = isString(b.packageId)
        ? (await db.query('SELECT id, name FROM packages WHERE id = $1 AND service_id = $2', [b.packageId, service.id]))
            .rows[0]
        : null;
      if (!pkg) fields.packageId = 'Gói không thuộc dịch vụ đã chọn.';
    }
    if (!isRealDate(b.preferredDate)) fields.preferredDate = 'Chọn ngày (YYYY-MM-DD).';
    else if (b.preferredDate < today()) fields.preferredDate = 'Ngày phải từ hôm nay trở đi.';
    if (!isTime(b.preferredTime)) fields.preferredTime = 'Chọn giờ (HH:mm).';
    else if (toMinutes(b.preferredTime) < OPEN || toMinutes(b.preferredTime) >= CLOSE)
      fields.preferredTime = 'Giờ phải trong giờ mở cửa 08:00–20:00.';
    const extraIds = b.extraIds ?? [];
    const { rows: extras } = await db.query('SELECT id, name FROM extras ORDER BY sort');
    const valid = (id) => extras.some((x) => x.id === id);
    if (!Array.isArray(extraIds) || !extraIds.every(valid) || new Set(extraIds).size !== extraIds.length)
      fields.extraIds = 'Dịch vụ thêm không hợp lệ.';
    const note = b.note ?? null;
    if (note !== null && (!isString(note) || note.length > 500)) fields.note = 'Ghi chú tối đa 500 ký tự.';
    throwIfInvalid(fields);

    const names = extraIds.map((id) => extras.find((x) => x.id === id).name);
    const text = `Yêu cầu đặt lịch: ${pkg ? pkg.name : service.name}, ${viDate(b.preferredDate)} lúc ${b.preferredTime}${names.length ? `, thêm ${names.join(', ')}` : ''}.`;
    const requestDetails = {
      serviceId: service.id,
      packageId: pkg ? pkg.id : null,
      preferredDate: b.preferredDate,
      preferredTime: b.preferredTime,
      extraIds,
      note,
    };
    await db.query(
      "UPDATE conversations SET status = 'Đang tư vấn' WHERE id = $1 AND status IN ('Đã chốt lịch', 'Hoàn thành')",
      [c.id],
    );
    // The name every registered customer starts with (routes/auth.js); a topic already set stays.
    await db.query("UPDATE conversations SET topic = $2 WHERE id = $1 AND topic = 'Buổi chụp mới'", [
      c.id,
      (pkg ?? service).name,
    ]);
    return addMessage(db, c.id, user, { type: 'request', text, requestDetails });
  });
  conversationChanged(req.params.id);
  res.status(201).json({ message });
});

// The customer chose this time, so the proposal is stored as agreed (R2) and the booking waits for its 30% (R4).
r.post('/conversations/:id/requests/:messageId/confirm', async (req, res) => {
  const user = need(req, ['admin'], 'Chỉ admin mới xác nhận được yêu cầu đặt lịch.');
  const out = await tx(async (db) => {
    const c = await findConversation(db, req, req.params.id, undefined, 'FOR UPDATE OF c');
    const { messageId } = req.params;
    const found =
      isId(messageId) &&
      (
        await db.query("SELECT 1 FROM messages WHERE id = $1 AND conversation_id = $2 AND type = 'request'", [
          messageId,
          c.id,
        ])
      ).rowCount;
    if (!found) throw notFound('Không tìm thấy yêu cầu đặt lịch này.');
    await lockSchedule(db);
    const p = await pendingRequest(db, c);
    if (p?.messageId !== messageId) throw conflict('Yêu cầu này không còn chờ xác nhận.');
    const perPerson = p.service.price_unit === 'người';
    const quantity = req.body.quantity ?? (perPerson ? null : 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 200)
      throwIfInvalid({ quantity: perPerson ? 'Nhập số người từ 1 đến 200.' : 'Số lượng từ 1 đến 200.' });
    if (!p.available) throw conflict(p.reason);

    await db.query(
      "UPDATE proposals SET status = 'Đã từ chối' WHERE conversation_id = $1 AND status = 'Chờ khách trả lời'",
      [c.id],
    );
    const { proposal, message } = await propose(db, c.id, user, p.slot, p.slot.date, 'Đã đồng ý');
    await db.query("UPDATE conversations SET status = 'Đã chốt lịch' WHERE id = $1", [c.id]);
    const bookingId = await insertBooking(db, {
      customerId: c.customer_id,
      conversationId: c.id,
      proposalId: proposal.id,
      pkg: p.pkg,
      shootType: p.service.name,
      quantity,
      slot: pickSlot(p.slot),
      extras: p.extras.map(({ id, name }) => ({ id, name })),
      note: p.details.note,
    });
    return {
      proposal: { ...proposal, bookingId },
      message,
      booking: await publicBooking(db, await loadBooking(db, bookingId, user)),
    };
  });
  conversationChanged(req.params.id);
  res.status(201).json(out);
});

r.post('/conversations/:id/proposals', async (req, res) => {
  const user = need(req, ['admin'], 'Chỉ admin mới gửi được đề xuất lịch.');
  const out = await tx(async (db) => {
    const c = await findConversation(db, req, req.params.id, undefined, 'FOR UPDATE OF c');
    const body = req.body ?? {};
    throwIfInvalid(validateSlot(body, await resources(db), { futureOnly: true }));
    if (c.status === 'Đã chốt lịch' || c.status === 'Hoàn thành')
      throw conflict(`Hội thoại đã ở trạng thái "${c.status}", không gửi thêm đề xuất.`);
    const slot = pickSlot(body);
    await lockSchedule(db);
    const result = await checkSlot(db, slot);
    if (!result.available) {
      const who = result.clashes.map((x) => `${x.resourceName} đã có lịch ${x.busyStart}–${x.busyEnd}`).join(', ');
      throw conflict(`Trùng lịch: ${who} ngày ${viDate(slot.date)}. ${suggestionText(result)}`);
    }
    // Only "Chưa trả lời" changes here: the closed ones were refused above.
    await db.query("UPDATE conversations SET status = 'Đang tư vấn' WHERE id = $1", [c.id]);
    return propose(db, c.id, user, await namedSlot(db, slot), slot.date, 'Chờ khách trả lời');
  });
  conversationChanged(req.params.id);
  res.status(201).json(out);
});

r.post('/conversations/:id/proposals/:proposalId/answer', async (req, res) => {
  need(req, ['customer'], 'Chỉ khách hàng mới trả lời được đề xuất.');
  const out = await tx(async (db) => {
    const { id, proposalId } = req.params;
    const c = isId(id)
      ? (await db.query('SELECT id, customer_id, status FROM conversations WHERE id = $1 FOR UPDATE', [id])).rows[0]
      : null;
    if (!c) throw notFound('Không tìm thấy hội thoại.');
    const p = isId(proposalId)
      ? (
          await db.query('SELECT * FROM proposals WHERE id = $1 AND conversation_id = $2 FOR UPDATE', [
            proposalId,
            c.id,
          ])
        ).rows[0]
      : null;
    if (!p) throw notFound('Không tìm thấy đề xuất.');
    if (c.customer_id !== req.user.id) throw forbidden('Bạn không có quyền trả lời đề xuất này.');
    const { answer } = req.body ?? {};
    throwIfInvalid(
      ['accept', 'decline'].includes(answer) ? {} : { answer: 'Câu trả lời phải là accept hoặc decline.' },
    );
    if (p.status !== 'Chờ khách trả lời') throw conflict('Đề xuất này đã được trả lời.');

    p.status = answer === 'accept' ? 'Đã đồng ý' : 'Đã từ chối';
    await db.query('UPDATE proposals SET status = $1 WHERE id = $2', [p.status, p.id]);
    if (answer === 'accept') {
      c.status = 'Đã chốt lịch';
      await db.query('UPDATE conversations SET status = $1 WHERE id = $2', [c.status, c.id]);
    }
    return { proposal: toProposal(p), conversation: { id: c.id, status: c.status } };
  });
  conversationChanged(req.params.id);
  res.json(out);
});

export default r;
