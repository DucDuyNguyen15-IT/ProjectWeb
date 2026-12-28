// 11-files.md — sample photos (public). Every image answer has an image Content-Type and nosniff.
import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { query } from '../db/pool.js';
import { config } from '../config.js';
import { need } from '../middleware/auth.js';
import { notFound, forbidden } from '../middleware/errors.js';
import { mayView } from './gallery.js';
import { sampleSvg } from '../services/images.js';

const SAMPLE_DIR = path.join(import.meta.dirname, '..', 'assets', 'samples');

const r = Router();

// .jpg: the licensed photo in src/assets/samples, found from the database row, never from :file. .svg: the old drawing.
r.get('/files/samples/:file', async (req, res) => {
  const m = /^(smp-\d{1,9})\.(jpg|svg)$/.exec(req.params.file);
  if (!m) throw notFound('Không có ảnh này.');
  const { rows } = await query('SELECT id, title, sort FROM samples WHERE id = $1', [m[1]]);
  if (!rows[0]) throw notFound('Không có ảnh này.');
  if (m[2] === 'svg') return res.type('image/svg+xml').send(sampleSvg(rows[0].title, rows[0].sort));
  let photo;
  try {
    photo = await fs.readFile(path.join(SAMPLE_DIR, `${rows[0].id}.jpg`));
  } catch (err) {
    if (err.code === 'ENOENT') throw notFound('Không có ảnh này.');
    throw err;
  }
  res.type('image/jpeg').send(photo);
});

// Preview photos need a token (S4). The file on disk is found from the database row, never from :file (S5).
r.get('/files/previews/:file', async (req, res) => {
  const user = need(req, ['customer', 'admin', 'staff'], 'Bạn không có quyền xem ảnh này.');
  if (!/^ph-\d{1,9}$/.test(req.params.file)) throw notFound('Không có ảnh này.');
  const {
    rows: [p],
  } = await query(
    `SELECT ph.storage_name, ph.mime, b.id, b.customer_id, b.makeup, b.shoot
       FROM photos ph JOIN bookings b ON b.id = ph.booking_id WHERE ph.id = $1`,
    [req.params.file],
  );
  if (!p) throw notFound('Không có ảnh này.');
  if (!(await mayView({ query }, user, p))) throw forbidden('Bạn không có quyền xem ảnh này.');
  const data = await fs.readFile(path.join(config.uploadDir, path.basename(p.storage_name))).catch(() => null);
  if (!data) throw notFound('Không có ảnh này.');
  res.set('Cache-Control', 'private, no-store').type(p.mime).send(data);
});

export default r;
