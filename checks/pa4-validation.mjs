// Gửi body sai tới mọi POST/PUT/PATCH trong docs/api/README.md; mong đợi 400 + lỗi đúng field.
const B = 'http://localhost:3001/api';
const tok = {};
async function login(u) {
  const r = await fetch(`${B}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: `${u}@gradstudio.test`, password: `${u}-demo` }) });
  tok[u] = (await r.json()).token;
}
for (const u of ['linh', 'thao', 'tuan', 'superadmin', 'giabao']) await login(u);

async function send(method, path, who, body, raw) {
  const r = await fetch(B + path, {
    method,
    headers: { 'content-type': 'application/json', ...(who ? { authorization: `Bearer ${tok[who]}` } : {}) },
    body: raw ?? JSON.stringify(body),
  });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, j };
}

const rows = [];
async function expect400(label, method, path, who, body, fields) {
  const { status, j } = await send(method, path, who, body);
  const got = Object.keys(j?.error?.fields ?? {});
  const missing = fields.filter(f => !got.some(g => g === f || g.startsWith(f + '.') || g.startsWith(f + '[')));
  const ok = status === 400 && j?.error?.code === 'VALIDATION' && missing.length === 0;
  rows.push({ ok, label, status, want: fields.join(','), got: got.join(',') });
}

const long = n => 'a'.repeat(n);
const P = '/conversations/c-linh/proposals';
const goodShoot = { start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' };

// 01 auth
await expect400('login {}', 'POST', '/auth/login', null, {}, ['email', 'password']);
await expect400('login email number', 'POST', '/auth/login', null, { email: 5, password: 'x' }, ['email']);
await expect400('login password 129', 'POST', '/auth/login', null, { email: 'linh@gradstudio.test', password: long(129) }, ['password']);
// 03 messages
await expect400('message {}', 'POST', '/conversations/c-linh/messages', 'linh', {}, ['text']);
await expect400('message blank', 'POST', '/conversations/c-linh/messages', 'linh', { text: '   ' }, ['text']);
await expect400('message 1001', 'POST', '/conversations/c-linh/messages', 'linh', { text: long(1001) }, ['text']);
await expect400('message number', 'POST', '/conversations/c-linh/messages', 'linh', { text: 5 }, ['text']);
// 03 requests
await expect400('request {}', 'POST', '/conversations/c-linh/requests', 'linh', {}, ['serviceId', 'preferredDate', 'preferredTime']);
await expect400('request bad values', 'POST', '/conversations/c-linh/requests', 'linh', { serviceId: 'svc-x', preferredDate: '2026-10-30', preferredTime: '25:00', extraIds: ['ex-x'], note: long(501) }, ['serviceId', 'preferredTime', 'extraIds', 'note']);
await expect400('request past date', 'POST', '/conversations/c-linh/requests', 'linh', { serviceId: 'svc-tot-nghiep', preferredDate: '2026-01-01', preferredTime: '09:00' }, ['preferredDate']);
// 03 proposals
await expect400('proposal {}', 'POST', P, 'thao', {}, ['date', 'shoot']);
await expect400('proposal bad room, makeup no staff', 'POST', P, 'thao', { date: '2026-10-24', makeup: { start: '13:00', end: '14:00' }, shoot: { ...goodShoot, roomId: 'room-z' } }, ['makeup.staffId', 'shoot.roomId']);
await expect400('proposal past date', 'POST', P, 'thao', { date: '2026-01-01', shoot: goodShoot }, ['date']);
await expect400('proposal shoot.end before start', 'POST', P, 'thao', { date: '2026-10-24', shoot: { ...goodShoot, end: '13:00' } }, ['shoot.end']);
// answer: needs a proposal
const pr = await send('POST', P, 'thao', { date: '2026-10-24', makeup: { start: '13:00', end: '14:00', staffId: 'u-mai' }, shoot: goodShoot });
const pid = pr.j?.proposal?.id;
await expect400('answer {}', 'POST', `${P}/${pid}/answer`, 'linh', {}, ['answer']);
await expect400('answer yes', 'POST', `${P}/${pid}/answer`, 'linh', { answer: 'yes' }, ['answer']);
// 04 schedule/check
await expect400('check {}', 'POST', '/schedule/check', 'thao', {}, ['date', 'shoot']);
await expect400('check bad', 'POST', '/schedule/check', 'thao', { date: '2026-02-30', shoot: { start: '07:00', end: '21:00', staffId: 'u-mai', roomId: 'room-b' } }, ['date', 'shoot.start', 'shoot.end', 'shoot.staffId']);
// 05 bookings
await expect400('booking {}', 'POST', '/bookings', 'thao', {}, ['conversationId', 'proposalId', 'packageId', 'shootType']);
await expect400('booking bad optional', 'POST', '/bookings', 'thao', { conversationId: 'c-linh', proposalId: pid, packageId: 'pkg-tn-premium', shootType: 'x', quantity: 0, extraIds: ['ex-makeup', 'ex-makeup'], note: long(501) }, ['quantity', 'extraIds', 'note']);
await expect400('booking quantity string', 'POST', '/bookings', 'thao', { conversationId: 'c-linh', proposalId: pid, packageId: 'pkg-tn-premium', shootType: 'x', quantity: '2' }, ['quantity']);
await expect400('reschedule {}', 'PATCH', '/bookings/GS-1022', 'thao', {}, ['date', 'shoot']);
await expect400('reschedule past, makeup staff as photo', 'PATCH', '/bookings/GS-1022', 'thao', { date: '2026-01-01', shoot: { ...goodShoot, staffId: 'u-mai' } }, ['date', 'shoot.staffId']);
await expect400('cancel {}', 'POST', '/bookings/GS-1022/cancel', 'thao', {}, ['reason']);
await expect400('cancel 501', 'POST', '/bookings/GS-1022/cancel', 'thao', { reason: long(501) }, ['reason']);
await expect400('final-link {}', 'PUT', '/bookings/GS-1023/final-link', 'thao', {}, ['url']);
await expect400('final-link http', 'PUT', '/bookings/GS-1023/final-link', 'thao', { url: 'http://drive.example.com/x' }, ['url']);
await expect400('final-link number', 'PUT', '/bookings/GS-1023/final-link', 'thao', { url: 5 }, ['url']);
// 06 payments
await expect400('payment {}', 'POST', '/bookings/GS-1022/payments', 'giabao', {}, ['type']);
await expect400('payment type x', 'POST', '/bookings/GS-1022/payments', 'giabao', { type: 'full' }, ['type']);
await expect400('vnpay-return {}', 'POST', '/payments/vnpay-return', 'linh', {}, ['vnp_TxnRef', 'vnp_Amount', 'vnp_ResponseCode', 'vnp_TransactionStatus', 'vnp_SecureHash']);
await expect400('vnpay-return bad formats', 'POST', '/payments/vnpay-return', 'linh', { vnp_TxnRef: 'x', vnp_Amount: 'abc', vnp_ResponseCode: '0', vnp_TransactionStatus: 'xx', vnp_SecureHash: 'zz' }, ['vnp_Amount', 'vnp_ResponseCode', 'vnp_TransactionStatus', 'vnp_SecureHash']);
// 08 jobs
await expect400('job {}', 'PATCH', '/jobs/job-1', 'tuan', {}, ['status']);
await expect400('job status Done', 'PATCH', '/jobs/job-1', 'tuan', { status: 'Done' }, ['status']);
// 09 selection
await expect400('selection {}', 'PUT', '/bookings/GS-1023/selection', 'linh', {}, ['photoIds']);
await expect400('selection string', 'PUT', '/bookings/GS-1023/selection', 'linh', { photoIds: 'ph-1' }, ['photoIds']);
await expect400('selection []', 'PUT', '/bookings/GS-1023/selection', 'linh', { photoIds: [] }, ['photoIds']);
await expect400('selection dup', 'PUT', '/bookings/GS-1023/selection', 'linh', { photoIds: ['ph-1', 'ph-1'] }, ['photoIds']);
await expect400('selection 31', 'PUT', '/bookings/GS-1023/selection', 'linh', { photoIds: Array.from({ length: 31 }, (_, i) => `ph-${i + 1}`) }, ['photoIds']);
// 10 admin
await expect400('admin {}', 'POST', '/admins', 'superadmin', {}, ['name', 'email', 'password']);
await expect400('admin bad', 'POST', '/admins', 'superadmin', { name: 'A', email: 'abc', password: 'short' }, ['name', 'email', 'password']);
await expect400('settings {}', 'PUT', '/settings', 'superadmin', {}, ['openingHours', 'reminderHoursBefore']);
await expect400('settings bad', 'PUT', '/settings', 'superadmin', { openingHours: { open: '04:00', close: '23:30' }, reminderHoursBefore: 169 }, ['openingHours.open', 'openingHours.close', 'reminderHoursBefore']);
await expect400('settings string hours', 'PUT', '/settings', 'superadmin', { openingHours: { open: '08:00', close: '20:00' }, reminderHoursBefore: '24' }, ['reminderHoursBefore']);
// 08 previews with no file
{
  const fd = new FormData();
  const r = await fetch(`${B}/bookings/GS-1023/previews`, { method: 'POST', headers: { authorization: `Bearer ${tok.tuan}` }, body: fd });
  const j = await r.json().catch(() => null);
  const got = Object.keys(j?.error?.fields ?? {});
  rows.push({ ok: r.status === 400 && got.includes('photos'), label: 'previews no file', status: r.status, want: 'photos', got: got.join(',') });
}
// broken JSON on every write endpoint
for (const [m, p, who] of [['POST', '/conversations/c-linh/messages', 'linh'], ['POST', P, 'thao'], ['POST', '/bookings', 'thao'], ['PATCH', '/bookings/GS-1022', 'thao'], ['PUT', '/settings', 'superadmin'], ['PATCH', '/jobs/job-1', 'tuan'], ['PUT', '/bookings/GS-1023/selection', 'linh'], ['POST', '/admins', 'superadmin']]) {
  const { status } = await send(m, p, who, null, '{"broken":');
  rows.push({ ok: status === 400, label: `broken JSON ${m} ${p}`, status, want: '400', got: '' });
}

for (const r of rows) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.label.padEnd(42)} ${r.status}  want[${r.want}] got[${r.got}]`);
console.log(`\n${rows.filter(r => r.ok).length}/${rows.length} PASS`);
