// 02-catalog.md — public to read; only the admin edits a package.
import { Router } from 'express';
import { query } from '../db/pool.js';
import { need } from '../middleware/auth.js';
import { notFound, throwIfInvalid } from '../middleware/errors.js';
import { isString, isId } from '../middleware/check.js';
import { vnIso } from '../services/time.js';

const r = Router();

const publicPackage = (p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  price: p.price,
  durationMinutes: p.duration_minutes,
  editedPhotos: p.edited_photos,
  includes: p.includes,
});

r.get('/services', async (req, res) => {
  const { rows: services } = await query('SELECT id, name, description, price_unit FROM services ORDER BY sort');
  const { rows: pkgs } = await query('SELECT * FROM packages ORDER BY price, sort');
  res.json({
    services: services.map((s) => {
      const packages = pkgs.filter((p) => p.service_id === s.id).map(publicPackage);
      return {
        id: s.id,
        name: s.name,
        description: s.description,
        fromPrice: Math.min(...packages.map((p) => p.price)),
        priceUnit: s.price_unit,
        packages,
      };
    }),
  });
});

// What the admin may change: body field → column, how it is read, and when it is right. Column names never come from the request.
const between = (min, max) => (n) => Number.isInteger(n) && n >= min && n <= max;
const line = (v, min) =>
  isString(v) && v.trim().length >= min && v.trim().length <= 100 && !/\p{Cc}/u.test(v) ? v.trim() : null;
const EDITABLE = {
  name: { column: 'name', ok: (v) => line(v, 2), store: (v) => v.trim(), message: 'Tên gói từ 2 đến 100 ký tự.' },
  description: {
    column: 'description',
    // Line breaks are fine, other control characters are not.
    ok: (v) => isString(v) && v.trim().length >= 10 && v.trim().length <= 600 && !/[^\P{Cc}\n]/u.test(v),
    store: (v) => v.trim(),
    message: 'Mô tả gói từ 10 đến 600 ký tự.',
  },
  // 20.000đ: the 30% deposit must reach VNPay's minimum of 5.000đ. 10.000.000đ × 200 people still fits the column.
  price: {
    column: 'price',
    ok: between(20_000, 10_000_000),
    message: 'Giá từ 20.000đ đến 10.000.000đ, là số nguyên.',
  },
  durationMinutes: { column: 'duration_minutes', ok: between(30, 600), message: 'Thời lượng từ 30 đến 600 phút.' },
  editedPhotos: { column: 'edited_photos', ok: between(1, 200), message: 'Số ảnh chỉnh sửa từ 1 đến 200.' },
  includes: {
    column: 'includes',
    ok: (v) => Array.isArray(v) && v.length >= 1 && v.length <= 10 && v.every((x) => line(x, 1)),
    store: (v) => JSON.stringify(v.map((x) => x.trim())),
    message: 'Nhập 1 đến 10 dòng, mỗi dòng tối đa 100 ký tự.',
  },
};

r.patch('/packages/:id', async (req, res) => {
  need(req, ['admin'], 'Chỉ admin mới sửa được gói chụp.');
  const { id } = req.params;
  if (!isId(id) || !(await query('SELECT 1 FROM packages WHERE id = $1', [id])).rowCount)
    throw notFound('Không tìm thấy gói chụp này.');
  const sent = Object.keys(EDITABLE).filter((key) => req.body[key] !== undefined);
  const fields = {};
  for (const key of sent) if (!EDITABLE[key].ok(req.body[key])) fields[key] = EDITABLE[key].message;
  if (!sent.length) fields.body = 'Chưa có thay đổi nào.';
  throwIfInvalid(fields);
  const { rows } = await query(
    `UPDATE packages SET ${sent.map((key, i) => `${EDITABLE[key].column} = $${i + 2}`).join(', ')} WHERE id = $1 RETURNING *`,
    [id, ...sent.map((key) => (EDITABLE[key].store ?? ((v) => v))(req.body[key]))],
  );
  res.json({ package: publicPackage(rows[0]) });
});

r.get('/extras', async (req, res) => {
  const { rows } = await query('SELECT id, name, price, duration_minutes, description FROM extras ORDER BY sort');
  res.json({
    extras: rows.map((x) => ({
      id: x.id,
      name: x.name,
      price: x.price,
      durationMinutes: x.duration_minutes,
      description: x.description,
    })),
  });
});

r.get('/samples', async (req, res) => {
  const { serviceId } = req.query;
  if (serviceId !== undefined && serviceId !== '') {
    const { rows } = await query('SELECT 1 FROM services WHERE id = $1', [String(serviceId)]);
    throwIfInvalid(rows.length ? {} : { serviceId: 'Không có dịch vụ này.' });
  }
  const filter = serviceId ? String(serviceId) : null;
  const { rows } = await query(
    'SELECT id, service_id, title, alt FROM samples WHERE ($1::text IS NULL OR service_id = $1) ORDER BY id',
    [filter],
  );
  res.json({
    samples: rows.map((s) => ({
      id: s.id,
      serviceId: s.service_id,
      title: s.title,
      imageUrl: `/api/files/samples/${s.id}.jpg`,
      alt: s.alt,
    })),
  });
});

r.get('/reviews', async (req, res) => {
  const { rows } = await query('SELECT * FROM reviews ORDER BY created_at DESC');
  res.json({
    reviews: rows.map((x) => ({
      id: x.id,
      authorName: x.author_name,
      serviceId: x.service_id,
      rating: x.rating,
      text: x.text,
      createdAt: vnIso(x.created_at),
    })),
  });
});

export default r;
