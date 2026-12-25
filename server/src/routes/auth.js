// 01-auth.md
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db/pool.js';
import { signToken, need } from '../middleware/auth.js';
import { unauthenticated, throwIfInvalid } from '../middleware/errors.js';
import { isString } from '../middleware/check.js';

const r = Router();
// Compared when the e-mail is unknown, so both failures take the same time and give the same answer.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

r.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const fields = {};
  if (!isString(email) || !email.trim()) fields.email = 'Nhập e-mail.';
  else if (email.length < 3 || email.length > 254 || !email.includes('@')) fields.email = 'E-mail chưa đúng dạng.';
  if (!isString(password) || !password) fields.password = 'Nhập mật khẩu.';
  else if (password.length > 128) fields.password = 'Mật khẩu tối đa 128 ký tự.';
  throwIfInvalid(fields);

  const { rows } = await query(
    'SELECT id, name, role, password_hash FROM users WHERE email = $1 AND password_hash IS NOT NULL',
    [email.trim().toLowerCase()],
  );
  const u = rows[0];
  const ok = await bcrypt.compare(password, u ? u.password_hash : DUMMY_HASH);
  if (!u || !ok) throw unauthenticated('E-mail hoặc mật khẩu không đúng.');
  res.json({ token: signToken(u), user: { id: u.id, name: u.name, role: u.role } });
});

r.get('/auth/me', (req, res) => {
  const u = need(req, ['customer', 'admin', 'staff', 'superadmin']);
  res.json({ user: u });
});

export default r;
