// 09-gallery.md — gallery preview của booking và chọn ảnh. Kèm ảnh preview minh họa /api/files/previews/<id>.svg
// (không phải endpoint của contract, chỉ phục vụ ảnh; không có ảnh người thật).
import { state, requireRole, notFound, conflict, throwIfInvalid } from '../lib/core.mjs';
import { findBooking, ensureCanView, ensureOwn, publicPhoto } from '../lib/bookings.mjs';

function galleryOf(b) {
  const photos = state.photos.filter((p) => p.bookingId === b.id);
  const selected = new Set(b.selectedPhotoIds);
  return {
    bookingId: b.id, bookingStatus: b.status, maxSelect: b.package.editedPhotos,
    selectedCount: photos.filter((p) => selected.has(p.id)).length,
    selectionLocked: b.status === 'Hoàn thành' || b.status === 'Đã hủy',
    photos: photos.map((p) => ({ ...publicPhoto(p), selected: selected.has(p.id) })),
  };
}

function read({ user, params }) {
  requireRole(user, ['customer', 'admin', 'staff'], 'Bạn không có quyền xem gallery này.');
  const b = findBooking(params.id);
  ensureCanView(user, b, 'Bạn không có quyền xem gallery này.');
  return { status: 200, body: { gallery: galleryOf(b) } };
}

function select({ user, params, body }) {
  requireRole(user, ['customer'], 'Chỉ khách hàng mới chọn ảnh được.');
  const b = findBooking(params.id);
  ensureOwn(user, b, 'Bạn không có quyền chọn ảnh của booking này.');
  const ids = body.photoIds;
  const max = b.package.editedPhotos;
  const inGallery = new Set(state.photos.filter((p) => p.bookingId === b.id).map((p) => p.id));
  let message = null;
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((x) => typeof x === 'string')) message = 'Chọn ít nhất một ảnh.';
  else if (new Set(ids).size !== ids.length) message = 'Mỗi ảnh chỉ chọn một lần.';
  else if (ids.length > max) message = `Gói của bạn cho chọn tối đa ${max} ảnh, bạn đang chọn ${ids.length}.`;
  else if (inGallery.size > 0) {
    const missing = ids.find((x) => !inGallery.has(x));
    if (missing) message = `Ảnh ${missing} không có trong gallery của booking này.`;
  }
  throwIfInvalid(message ? { photoIds: message } : {});
  if (b.status === 'Hoàn thành') throw conflict(`Booking ${b.id} đã hoàn thành, không đổi ảnh đã chọn được nữa.`);
  if (b.status === 'Đã hủy') throw conflict(`Booking ${b.id} đã hủy, không chọn ảnh được nữa.`);
  if (inGallery.size === 0) throw conflict(`Booking ${b.id} chưa có ảnh preview.`);
  b.selectedPhotoIds = [...ids];
  return { status: 200, body: { gallery: galleryOf(b) } };
}

const COLORS = ['#3f5a7a', '#5b6b4a', '#7a3f4f', '#6a5a8a', '#8a5a2b'];

// Ảnh preview minh họa: khung ảnh có số thứ tự, không có người.
function previewSvg({ params }) {
  const i = state.photos.findIndex((p) => `${p.id}.svg` === params.file);
  if (i < 0) throw notFound('Không có ảnh này.');
  const p = state.photos[i];
  const label = `${p.bookingId} · ${p.name}`.replace(/[<&>]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" role="img"><title>${label}</title>`
    + `<rect width="600" height="400" fill="${COLORS[i % COLORS.length]}"/>`
    + '<path d="M0 320 L170 190 L280 280 L400 160 L600 320 L600 400 L0 400 Z" fill="#1f1a17" opacity=".45"/>'
    + '<circle cx="470" cy="100" r="44" fill="#f4e9d8" opacity=".6"/>'
    + `<text x="300" y="370" font-family="Georgia, serif" font-size="26" fill="#fffaf2" text-anchor="middle">${label}</text></svg>`;
  return { status: 200, file: { type: 'image/svg+xml', data: svg } };
}

export const routes = [
  ['GET', '/api/bookings/:id/gallery', read],
  ['PUT', '/api/bookings/:id/selection', select],
  ['GET', '/api/files/previews/:file', previewSvg],
];
