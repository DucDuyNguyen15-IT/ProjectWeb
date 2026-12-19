// 11-files.md — sample illustrations (public). Every image answer has an image Content-Type and nosniff.
import { Router } from 'express';
import { query } from '../db/pool.js';
import { notFound } from '../middleware/errors.js';
import { sampleSvg } from '../services/images.js';

const r = Router();

r.get('/files/samples/:file', async (req, res) => {
  const m = /^(smp-\d{1,9})\.svg$/.exec(req.params.file);
  if (!m) throw notFound('Không có ảnh này.');
  const { rows } = await query('SELECT title, sort FROM samples WHERE id = $1', [m[1]]);
  if (!rows[0]) throw notFound('Không có ảnh này.');
  res.type('image/svg+xml').send(sampleSvg(rows[0].title, rows[0].sort));
});

export default r;
