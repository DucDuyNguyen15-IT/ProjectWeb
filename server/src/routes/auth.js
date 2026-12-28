// 01-auth.md
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, tx } from '../db/pool.js';
import { signToken, need } from '../middleware/auth.js';
import { unauthenticated, conflict, throwIfInvalid } from '../middleware/errors.js';
import { isString } from '../middleware/check.js';
import { config } from '../config.js';
import { sendCode, checkCode } from '../services/emailCheck.js';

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

// {email} ready to store, or {error} for fields.email.
function newEmail(value) {
  const email = isString(value) ? value.trim().toLowerCase() : '';
  if (!email) return { error: 'Nhập e-mail.' };
  if (email.length < 3 || email.length > 254 || !/^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+$/u.test(email))
    return { error: 'E-mail chưa đúng dạng.' };
  return { email };
}
const emailTaken = (email) => conflict(`E-mail ${email} đã được dùng.`);

r.post('/auth/register/code', async (req, res) => {
  const { email, error } = newEmail(req.body.email);
  throwIfInvalid(error ? { email: error } : {});
  const { rows } = await query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (rows[0]) throw emailTaken(email);
  res.json({ verificationToken: config.cognito ? await sendCode(email) : null });
});

r.post('/auth/register', async (req, res) => {
  const { body } = req;
  const fields = {};
  const name = isString(body.name) ? body.name.trim() : '';
  if (name.length < 2 || name.length > 100 || /\p{Cc}/u.test(name)) fields.name = 'Họ tên từ 2 đến 100 ký tự.';
  const { email, error } = newEmail(body.email);
  if (error) fields.email = error;
  if (!isString(body.password) || body.password.length < 8 || body.password.length > 128)
    fields.password = 'Mật khẩu từ 8 đến 128 ký tự.';
  throwIfInvalid(fields);

  if (config.cognito) await checkCode(body, email);
  const hash = await bcrypt.hash(body.password, 10);
  // The role is always 'customer': body.role is never read.
  const user = await tx(async (db) => {
    const id = randomUUID();
    const { rows } = await db.query(
      "INSERT INTO users (id, name, role, email, password_hash) VALUES ($1,$2,'customer',$3,$4) ON CONFLICT (email) DO NOTHING RETURNING id, name, role",
      [`u-${id}`, name, email, hash],
    );
    if (!rows[0]) throw emailTaken(email);
    // Nothing else creates a conversation: without this row the customer could never write to the studio.
    await db.query(
      "INSERT INTO conversations (id, customer_id, status, topic) VALUES ($1,$2,'Chưa trả lời','Buổi chụp mới')",
      [`c-${id}`, rows[0].id],
    );
    return rows[0];
  });
  res.status(201).json({ token: signToken(user), user });
});

r.get('/auth/me', (req, res) => {
  const u = need(req, ['customer', 'admin', 'staff', 'superadmin']);
  res.json({ user: u });
});

export default r;
