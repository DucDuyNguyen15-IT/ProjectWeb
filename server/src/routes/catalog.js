// 02-catalog.md — public, read-only.
import { Router } from 'express';
import { query } from '../db/pool.js';
import { throwIfInvalid } from '../middleware/errors.js';
import { vnIso } from '../services/time.js';

const r = Router();

r.get('/services', async (req, res) => {
  const { rows: services } = await query('SELECT id, name, description, price_unit FROM services ORDER BY sort');
  const { rows: pkgs } = await query('SELECT * FROM packages ORDER BY price, sort');
  res.json({
    services: services.map((s) => {
      const packages = pkgs
        .filter((p) => p.service_id === s.id)
        .map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          durationMinutes: p.duration_minutes,
          editedPhotos: p.edited_photos,
          includes: p.includes,
        }));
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
      imageUrl: `/api/files/samples/${s.id}.webp`,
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
