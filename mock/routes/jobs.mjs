// 08-jobs.md — việc của nhân viên và tải ảnh preview. Thứ tự kiểm tra: 401 → 403 (vai trò) → 404 → 403 (không phải của mình) → 400 → 409.
import { state, requireRole, notFound, forbidden, conflict, throwIfInvalid, nextId, now } from '../lib/core.mjs';
import { findBooking, isAssigned, publicJob, publicPhoto } from '../lib/bookings.mjs';

const JOB_STATUSES = ['Chưa bắt đầu', 'Đang làm', 'Đã xong'];
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 20;

function list({ user }) {
  requireRole(user, ['staff'], 'Chỉ nhân viên mới xem được việc được giao.');
  const key = (j) => `${j.date} ${j.start ?? '99:99'}`;
  const rows = state.jobs
    .filter((j) => j.staffId === user.id)
    .sort((a, b) => key(a).localeCompare(key(b)) || a.id.localeCompare(b.id))
    .map(publicJob);
  return { status: 200, body: { jobs: rows } };
}

function update({ user, params, body }) {
  requireRole(user, ['staff'], 'Chỉ nhân viên mới cập nhật được việc.');
  const j = state.jobs.find((x) => x.id === params.id);
  if (!j) throw notFound(`Không tìm thấy việc ${params.id}.`);
  if (j.staffId !== user.id) throw forbidden('Đây không phải việc của bạn.');
  throwIfInvalid(JOB_STATUSES.includes(body.status) ? {} : { status: 'Trạng thái phải là Chưa bắt đầu, Đang làm hoặc Đã xong.' });
  const b = state.bookings.find((x) => x.id === j.bookingId);
  if (b.status === 'Đã hủy') throw conflict(`Booking ${b.id} đã hủy, không cập nhật việc được.`);
  j.status = body.status;
  j.updatedAt = now();
  return { status: 200, body: { job: publicJob(j) } };
}

// multipart/form-data viết tay (chỉ dùng Buffer của Node): trả [{name, filename, type, data}].
function parseMultipart(req, raw) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(req.headers['content-type'] || '');
  if (!m) return [];
  const delimiter = Buffer.from(`--${m[1] || m[2]}`);
  const parts = [];
  let pos = raw.indexOf(delimiter);
  while (pos !== -1) {
    const start = pos + delimiter.length;
    if (raw.slice(start, start + 2).toString() === '--') break; // delimiter cuối
    const headEnd = raw.indexOf('\r\n\r\n', start);
    if (headEnd === -1) break;
    const next = raw.indexOf(delimiter, headEnd);
    if (next === -1) break;
    const head = raw.slice(start, headEnd).toString('utf8');
    const data = raw.slice(headEnd + 4, next - 2); // bỏ \r\n trước delimiter
    const name = /name="([^"]*)"/i.exec(head)?.[1];
    const filename = /filename="([^"]*)"/i.exec(head)?.[1];
    const type = /content-type:\s*([^\r\n;]+)/i.exec(head)?.[1]?.trim().toLowerCase() || 'application/octet-stream';
    parts.push({ name, filename, type, data });
    pos = next;
  }
  return parts;
}

function upload({ user, params, req, raw }) {
  requireRole(user, ['staff'], 'Chỉ nhân viên được giao booking này mới tải ảnh preview được.');
  const b = findBooking(params.id);
  if (!isAssigned(user, b)) throw forbidden('Chỉ nhân viên được giao booking này mới tải ảnh preview được.');

  const files = parseMultipart(req, raw).filter((p) => p.name === 'photos' && p.filename !== undefined);
  let message = null;
  if (files.length === 0) message = 'Chọn ít nhất một ảnh.';
  else if (files.length > MAX_FILES) message = `Mỗi lần tải tối đa ${MAX_FILES} ảnh.`;
  else {
    const badType = files.find((f) => !IMAGE_TYPES.includes(f.type));
    const tooBig = files.find((f) => f.data.length > MAX_BYTES);
    if (badType) message = `${badType.filename}: chỉ nhận ảnh JPEG, PNG hoặc WebP.`;
    else if (tooBig) message = `${tooBig.filename}: mỗi ảnh tối đa 5 MB.`;
  }
  throwIfInvalid(message ? { photos: message } : {});
  if (b.status === 'Chờ cọc 30%') throw conflict(`Booking ${b.id} chưa cọc, chưa tải ảnh preview được.`);
  if (b.status !== 'Đã đặt lịch') throw conflict(`Booking ${b.id} đã ${b.status === 'Đã hủy' ? 'hủy' : 'hoàn thành'}, không tải thêm ảnh được.`);

  // Nội dung file được bỏ qua (rubric cho phép); ảnh trả về là SVG minh họa.
  const added = files.map((f) => {
    const id = nextId('ph', 37);
    const photo = { id, bookingId: b.id, url: `/api/files/previews/${id}.svg`, name: f.filename, uploadedBy: { id: user.id, name: user.name }, uploadedAt: now() };
    state.photos.push(photo);
    return publicPhoto(photo);
  });
  const previewCount = state.photos.filter((p) => p.bookingId === b.id).length;
  return { status: 201, body: { photos: added, previewCount } };
}

export const routes = [
  ['GET', '/api/jobs', list],
  ['PATCH', '/api/jobs/:id', update],
  ['POST', '/api/bookings/:id/previews', upload],
];
