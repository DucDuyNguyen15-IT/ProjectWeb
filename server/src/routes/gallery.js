// 09-gallery.md — a booking's preview gallery and the customer's photo choice (R5). Order: 401 → 403 → 404 → 403 → 400 → 409.
import { Router } from 'express';
import { query, tx } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { notFound, forbidden, conflict, throwIfInvalid } from '../middleware/errors.js';
import { isId } from '../middleware/check.js';
import { bookingChanged } from '../realtime.js';
import { vnIso } from '../services/time.js';

const r = Router();

// customer: own booking; admin: any; staff: makeup/shoot staff of the booking or holder of one of its jobs (S4).
export async function mayView(db, user, b) {
  if (user.role === 'admin') return true;
  if (user.role === 'customer') return b.customer_id === user.id;
  if (user.role !== 'staff') return false;
  if (b.makeup?.staffId === user.id || b.shoot?.staffId === user.id) return true;
  const { rowCount } = await db.query('SELECT 1 FROM jobs WHERE booking_id = $1 AND staff_id = $2', [b.id, user.id]);
  return rowCount > 0;
}

async function findBooking(db, id, lock = false) {
  if (!isId(id)) throw notFound(`Không tìm thấy booking ${String(id).slice(0, 50)}.`);
  const {
    rows: [b],
  } = await db.query(
    `SELECT b.id, b.status, b.customer_id, b.makeup, b.shoot, b.selected_photo_ids, b.edited_photos
       FROM bookings b WHERE b.id = $1${lock ? ' FOR UPDATE OF b' : ''}`,
    [id],
  );
  if (!b) throw notFound(`Không tìm thấy booking ${id}.`);
  return b;
}

export const publicPhoto = (p) => ({
  id: p.id,
  url: `/api/files/previews/${p.id}`,
  name: p.name,
  uploadedBy: { id: p.uploaded_by, name: p.uploader_name },
  uploadedAt: vnIso(p.uploaded_at),
});

const photosOf = async (db, bookingId) =>
  (
    await db.query(
      'SELECT ph.*, u.name AS uploader_name FROM photos ph JOIN users u ON u.id = ph.uploaded_by WHERE ph.booking_id = $1 ORDER BY ph.seq',
      [bookingId],
    )
  ).rows;

async function galleryOf(db, b, selectedIds = b.selected_photo_ids) {
  const photos = await photosOf(db, b.id);
  const selected = new Set(selectedIds);
  return {
    bookingId: b.id,
    bookingStatus: b.status,
    maxSelect: b.edited_photos,
    selectedCount: photos.filter((p) => selected.has(p.id)).length,
    selectionLocked: b.status === 'Hoàn thành' || b.status === 'Đã hủy',
    photos: photos.map((p) => ({ ...publicPhoto(p), selected: selected.has(p.id) })),
  };
}

r.get('/bookings/:id/gallery', async (req, res) => {
  const user = need(req, ['customer', 'admin', 'staff'], 'Bạn không có quyền xem gallery này.');
  const b = await findBooking({ query }, req.params.id);
  if (!(await mayView({ query }, user, b))) throw forbidden('Bạn không có quyền xem gallery này.');
  res.json({ gallery: await galleryOf({ query }, b) });
});

r.put('/bookings/:id/selection', async (req, res) => {
  const user = need(req, ['customer'], 'Chỉ khách hàng mới chọn ảnh được.');
  const gallery = await tx(async (db) => {
    const b = await findBooking(db, req.params.id, true);
    if (b.customer_id !== user.id) throw forbidden('Bạn không có quyền chọn ảnh của booking này.');
    const ids = req.body.photoIds;
    const inGallery = new Set(
      (await db.query('SELECT id FROM photos WHERE booking_id = $1', [b.id])).rows.map((p) => p.id),
    );
    const max = b.edited_photos;
    let message = null;
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((x) => typeof x === 'string'))
      message = 'Chọn ít nhất một ảnh.';
    else {
      const dup = ids.find((x, i) => ids.indexOf(x) !== i);
      const missing = ids.find((x) => !inGallery.has(x));
      if (dup) message = `Ảnh ${dup.slice(0, 50)} được chọn hai lần.`;
      else if (ids.length > max) message = `Gói của bạn cho chọn tối đa ${max} ảnh, bạn đang chọn ${ids.length}.`;
      else if (missing && inGallery.size > 0)
        message = `Ảnh ${missing.slice(0, 50)} không có trong gallery của booking này.`;
    }
    throwIfInvalid(message ? { photoIds: message } : {});
    if (b.status === 'Hoàn thành') throw conflict(`Booking ${b.id} đã hoàn thành, không đổi ảnh đã chọn được nữa.`);
    if (b.status === 'Đã hủy') throw conflict(`Booking ${b.id} đã hủy, không chọn ảnh được nữa.`);
    if (inGallery.size === 0) throw conflict(`Booking ${b.id} chưa có ảnh preview.`);
    await db.query('UPDATE bookings SET selected_photo_ids = $2 WHERE id = $1', [b.id, JSON.stringify(ids)]);
    return galleryOf(db, b, ids);
  });
  bookingChanged(gallery.bookingId);
  res.json({ gallery });
});

export default r;
