// 01-auth.md
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, tx } from '../db/pool.js';
import {
  signToken,
  need,
  setSessionCookies,
  clearSessionCookies,
  refreshToken,
  sameOrigin,
} from '../middleware/auth.js';
import { unauthenticated, forbidden, conflict, validation, throwIfInvalid } from '../middleware/errors.js';
import { isString } from '../middleware/check.js';
import { config } from '../config.js';
import { sendCode, checkCode } from '../services/emailCheck.js';
import { openSession, rotateSession, closeSession, closeAllSessions } from '../services/sessions.js';
import { countTry, clearTries } from '../services/attempts.js';

const r = Router();
// Compared when the e-mail is unknown, so both failures take the same time and give the same answer.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const publicUser = (u) => ({ id: u.id, name: u.name, role: u.role });

// Signed in: a new session in the cookies. The token in the body is for tools; a web page (Origin) never gets it.
async function sendSession(req, res, u) {
  setSessionCookies(req, res, u, await openSession(u.id));
  const user = publicUser(u);
  res.json(req.get('origin') ? { user } : { token: signToken(u), user });
}

r.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const fields = {};
  if (!isString(email) || !email.trim()) fields.email = 'Nhập e-mail.';
  else if (email.length < 3 || email.length > 254 || !email.includes('@')) fields.email = 'E-mail chưa đúng dạng.';
  if (!isString(password) || !password) fields.password = 'Nhập mật khẩu.';
  else if (password.length > 128) fields.password = 'Mật khẩu tối đa 128 ký tự.';
  throwIfInvalid(fields);

  const address = email.trim().toLowerCase();
  const key = `login ${address} ${req.ip}`;
  countTry(key);
  const { rows } = await query(
    'SELECT id, name, role, password_hash, token_version FROM users WHERE email = $1 AND password_hash IS NOT NULL',
    [address],
  );
  const u = rows[0];
  const ok = await bcrypt.compare(password, u ? u.password_hash : DUMMY_HASH);
  if (!u || !ok) throw unauthenticated('E-mail hoặc mật khẩu không đúng.');
  clearTries(key);
  await sendSession(req, res, u);
});

r.post('/auth/refresh', async (req, res) => {
  const session = await rotateSession(refreshToken(req.headers));
  const u =
    session && (await query('SELECT id, name, role, token_version FROM users WHERE id = $1', [session.userId])).rows[0];
  if (!u) {
    clearSessionCookies(req, res);
    throw unauthenticated('Phiên đăng nhập đã hết hạn.');
  }
  setSessionCookies(req, res, u, session);
  res.json({ user: publicUser(u) });
});

r.post('/auth/logout', async (req, res) => {
  if (req.get('origin') && !sameOrigin(req.headers)) throw forbidden('Yêu cầu không đến từ trang GradStudio.');
  const token = refreshToken(req.headers);
  if (token) await closeSession(token);
  clearSessionCookies(req, res);
  res.json({ ok: true });
});

// {email} ready to store, or {error} for fields.email.
function newEmail(value) {
  const email = isString(value) ? value.trim().toLowerCase() : '';
  if (!email) return { error: 'Nhập e-mail.' };
  if (email.length < 3 || email.length > 254 || !/^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+$/u.test(email))
    return { error: 'E-mail chưa đúng dạng.' };
  return { email };
}
const badPassword = (v) => !isString(v) || v.length < 8 || v.length > 128;
const PASSWORD_RULE = 'Mật khẩu từ 8 đến 128 ký tự.';
const emailTaken = (email) => conflict(`E-mail ${email} đã được dùng.`);

r.post('/auth/register/code', async (req, res) => {
  const { email, error } = newEmail(req.body.email);
  throwIfInvalid(error ? { email: error } : {});
  const { rows } = await query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (rows[0]) throw emailTaken(email);
  res.json({ verificationToken: config.cognito ? await sendCode(email, 'register', { ip: req.ip }) : null });
});

r.post('/auth/register', async (req, res) => {
  const { body } = req;
  const fields = {};
  const name = isString(body.name) ? body.name.trim() : '';
  if (name.length < 2 || name.length > 100 || /\p{Cc}/u.test(name)) fields.name = 'Họ tên từ 2 đến 100 ký tự.';
  const { email, error } = newEmail(body.email);
  if (error) fields.email = error;
  if (badPassword(body.password)) fields.password = PASSWORD_RULE;
  throwIfInvalid(fields);

  if (config.cognito) await checkCode(body, email, 'register');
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
  await sendSession(req, res.status(201), user);
});

r.get('/auth/me', (req, res) => {
  const u = need(req, ['customer', 'admin', 'staff', 'superadmin']);
  res.json({ user: u });
});

const ALL = ['customer', 'admin', 'staff', 'superadmin'];
const PROFILE = 'name, email, phone';

r.get('/auth/profile', async (req, res) => {
  const { id } = need(req, ALL);
  const { rows } = await query(`SELECT ${PROFILE} FROM users WHERE id = $1`, [id]);
  res.json({ profile: rows[0] });
});

r.patch('/auth/profile', async (req, res) => {
  const { id } = need(req, ['customer'], 'Chỉ khách hàng mới thêm số điện thoại.');
  let { phone } = req.body;
  if (phone !== null) {
    phone = isString(phone) ? phone.replace(/[ .-]/g, '').replace(/^\+84/, '0') : '';
    if (!/^0\d{9}$/.test(phone)) throw validation({ phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.' });
  }
  const { rows } = await query(`UPDATE users SET phone = $2 WHERE id = $1 RETURNING ${PROFILE}`, [id, phone]);
  res.json({ profile: rows[0] });
});

// Every token and web session from before this stops working. Returns the account.
async function setPassword(id, password) {
  const { rows } = await query(
    'UPDATE users SET password_hash = $2, token_version = token_version + 1 WHERE id = $1 RETURNING id, name, role, token_version',
    [id, await bcrypt.hash(password, 10)],
  );
  await closeAllSessions(id);
  return rows[0];
}

r.post('/auth/password', async (req, res) => {
  const { id } = need(req, ALL);
  const { currentPassword, password } = req.body;
  const fields = {};
  if (!isString(currentPassword) || !currentPassword || currentPassword.length > 128)
    fields.currentPassword = 'Nhập mật khẩu đang dùng.';
  if (badPassword(password)) fields.password = PASSWORD_RULE;
  else if (password === currentPassword) fields.password = 'Mật khẩu mới phải khác mật khẩu đang dùng.';
  throwIfInvalid(fields);
  const key = `password ${id}`;
  countTry(key);
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [id]);
  if (!(await bcrypt.compare(currentPassword, rows[0].password_hash)))
    throw validation({ currentPassword: 'Mật khẩu đang dùng không đúng.' });
  clearTries(key);
  await sendSession(req, res, await setPassword(id, password));
});

const findAccount = async (email) =>
  (await query('SELECT id FROM users WHERE email = $1 AND password_hash IS NOT NULL', [email])).rows[0];

r.post('/auth/password/code', async (req, res) => {
  const { email, error } = newEmail(req.body.email);
  throwIfInvalid(error ? { email: error } : {});
  if (!config.cognito) return res.json({ verificationToken: null });
  const deliver = Boolean(await findAccount(email));
  res.json({ verificationToken: await sendCode(email, 'reset', { ip: req.ip, deliver }) });
});

r.post('/auth/password/reset', async (req, res) => {
  const { body } = req;
  const { email, error } = newEmail(body.email);
  const fields = error ? { email: error } : {};
  if (badPassword(body.password)) fields.password = PASSWORD_RULE;
  throwIfInvalid(fields);
  if (!config.cognito) throw conflict('Chưa đặt lại được mật khẩu qua e-mail. Liên hệ studio để được giúp.');
  const account = await findAccount(email);
  await checkCode(body, email, 'reset', { known: Boolean(account) });
  const u = await setPassword(account.id, body.password);
  clearTries(`login ${email} ${req.ip}`);
  await sendSession(req, res, u);
});

export default r;
