// 08-jobs.md — staff jobs and preview uploads. Order: 401 → 403 (role) → 404 → 403 (not yours) → 400 → 409.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { query, tx, nextId } from '../db/pool.js';
import { config } from '../config.js';
import { need } from '../middleware/auth.js';
import { notFound, forbidden, conflict, validation, throwIfInvalid } from '../middleware/errors.js';
import { isId } from '../middleware/check.js';
import { vnIso } from '../services/time.js';
import { publicPhoto } from './gallery.js';

const r = Router();
const JOB_STATUSES = ['Chưa bắt đầu', 'Đang làm', 'Đã xong'];
const MAX_BYTES = 5242880;
const MAX_FILES = 20;

const JOB_SQL = `SELECT j.*, b.status AS booking_status, b.customer_id, u.name AS customer_name, p.name AS package_name
  FROM jobs j JOIN bookings b ON b.id = j.booking_id JOIN users u ON u.id = b.customer_id JOIN packages p ON p.id = b.package_id`;

const publicJob = (j) => ({
  id: j.id,
  bookingId: j.booking_id,
  bookingStatus: j.booking_status,
  customer: { id: j.customer_id, name: j.customer_name },
  packageName: j.package_name,
  task: j.task,
  title: j.title,
  date: j.date,
  start: j.start_time,
  end: j.end_time,
  place: j.place,
  status: j.status,
  updatedAt: vnIso(j.updated_at),
});

r.get('/jobs', async (req, res) => {
  const user = need(req, ['staff'], 'Chỉ nhân viên mới xem được việc được giao.');
  // A timed job comes before an edit job (no time) of the same date.
  const { rows } = await query(`${JOB_SQL} WHERE j.staff_id = $1 ORDER BY j.date, j.start_time NULLS LAST, j.id`, [
    user.id,
  ]);
  res.json({ jobs: rows.map(publicJob) });
});

r.patch('/jobs/:id', async (req, res) => {
  const user = need(req, ['staff'], 'Chỉ nhân viên mới cập nhật được việc.');
  const id = req.params.id;
  const job = await tx(async (db) => {
    if (!isId(id)) throw notFound('Không tìm thấy việc này.');
    const {
      rows: [j],
    } = await db.query(`${JOB_SQL} WHERE j.id = $1 FOR UPDATE OF j`, [id]);
    if (!j) throw notFound(`Không tìm thấy việc ${id}.`);
    if (j.staff_id !== user.id) throw forbidden('Đây không phải việc của bạn.');
    throwIfInvalid(
      JOB_STATUSES.includes(req.body.status)
        ? {}
        : { status: 'Trạng thái phải là Chưa bắt đầu, Đang làm hoặc Đã xong.' },
    );
    if (j.booking_status === 'Đã hủy') throw conflict(`Booking ${j.booking_id} đã hủy, không cập nhật việc được.`);
    const {
      rows: [u],
    } = await db.query(
      'UPDATE jobs SET status = $3, updated_at = now() WHERE id = $1 AND staff_id = $2 RETURNING status, updated_at',
      [id, user.id, req.body.status],
    );
    return publicJob({ ...j, ...u });
  });
  res.json({ job });
});

// ---- preview upload (S5) ----
const UPLOAD_FORBIDDEN = 'Chỉ nhân viên chụp hoặc chỉnh ảnh của booking này mới tải ảnh preview được.';
const NOT_IMAGE = 'nội dung không phải ảnh JPEG, PNG hoặc WebP.';
const displayName = (n) => String(n ?? '').slice(0, 255);

// The type comes only from the file's first bytes, never from its name or declared Content-Type.
function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
    return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { mime: 'image/png', ext: 'png' };
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP')
    return { mime: 'image/webp', ext: 'webp' };
  return null;
}

// Memory storage with limits: busboy stops reading as soon as a file passes 5 MB or a 21st file starts.
const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: MAX_FILES, fields: 50, fieldSize: 100 * 1024 },
  preservePath: true, // keep "../../index.js" as the display name; it is never used as a path
  fileFilter: (req, file, cb) => cb(null, file.fieldname === 'photos'), // other file fields are ignored
}).any();

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: (e) => `${displayName(e.filename) || 'Ảnh'}: mỗi ảnh tối đa 5 MB.`,
  LIMIT_FILE_COUNT: () => `Mỗi lần tải tối đa ${MAX_FILES} ảnh.`,
};

const readFiles = (req, res) =>
  new Promise((resolve, reject) => {
    receive(req, res, (err) => {
      if (!err) return resolve((req.files ?? []).filter((f) => f.fieldname === 'photos'));
      const msg = MULTER_MESSAGES[err.code];
      if (msg) return reject(validation({ photos: msg(err) }));
      if (err instanceof multer.MulterError || /multipart|boundary/i.test(err.message))
        return reject(validation({ photos: 'Gửi ảnh dạng multipart/form-data, field photos.' }));
      reject(err);
    });
  });

async function uploadBooking(db, user, id, lock = false) {
  if (!isId(id)) throw notFound('Không tìm thấy booking này.');
  const {
    rows: [b],
  } = await db.query(`SELECT id, status FROM bookings WHERE id = $1${lock ? ' FOR UPDATE' : ''}`, [id]);
  if (!b) throw notFound(`Không tìm thấy booking ${id}.`);
  const { rowCount } = await db.query(
    "SELECT 1 FROM jobs WHERE booking_id = $1 AND staff_id = $2 AND task IN ('photo', 'edit')",
    [id, user.id],
  );
  if (!rowCount) throw forbidden(UPLOAD_FORBIDDEN);
  if (b.status === 'Chờ cọc 30%') throw conflict(`Booking ${b.id} chưa cọc, chưa tải ảnh preview được.`);
  if (b.status === 'Hoàn thành') throw conflict(`Booking ${b.id} đã hoàn thành, không thêm ảnh preview được nữa.`);
  if (b.status === 'Đã hủy') throw conflict(`Booking ${b.id} đã hủy, không thêm ảnh preview được nữa.`);
  return b;
}

r.post('/bookings/:id/previews', async (req, res) => {
  const user = need(req, ['staff'], UPLOAD_FORBIDDEN);
  await uploadBooking({ query }, user, req.params.id); // 404 / 403 / 409 before any file is read

  const files = await readFiles(req, res);
  let message = null;
  if (files.length === 0) message = 'Chọn ít nhất một ảnh.';
  const typed = files.map((f) => ({ f, type: sniff(f.buffer) }));
  const bad = typed.find((t) => !t.type);
  if (!message && bad) message = `${displayName(bad.f.originalname)}: ${NOT_IMAGE}`;
  throwIfInvalid(message ? { photos: message } : {});

  // Every file passed: write them under server-made names, then record them in one transaction; on failure remove them.
  await fs.mkdir(config.uploadDir, { recursive: true });
  const written = [];
  try {
    for (const t of typed) {
      t.storage = `${crypto.randomBytes(16).toString('hex')}.${t.type.ext}`;
      const file = path.join(config.uploadDir, t.storage);
      await fs.writeFile(file, t.f.buffer, { flag: 'wx' });
      written.push(file);
    }
    const out = await tx(async (db) => {
      const b = await uploadBooking(db, user, req.params.id, true);
      const photos = [];
      for (const t of typed) {
        const id = `ph-${await nextId(db, 'ph')}`;
        const {
          rows: [p],
        } = await db.query(
          `INSERT INTO photos (id, booking_id, name, storage_name, mime, uploaded_by, uploaded_at) VALUES ($1,$2,$3,$4,$5,$6,now())
           RETURNING id, name, uploaded_by, uploaded_at`,
          [id, b.id, displayName(t.f.originalname), t.storage, t.type.mime, user.id],
        );
        photos.push(publicPhoto({ ...p, uploader_name: user.name }));
      }
      const {
        rows: [c],
      } = await db.query('SELECT count(*)::int AS n FROM photos WHERE booking_id = $1', [b.id]);
      return { photos, previewCount: c.n };
    });
    res.status(201).json(out);
  } catch (e) {
    await Promise.all(written.map((f) => fs.rm(f, { force: true })));
    throw e;
  }
});

export default r;
