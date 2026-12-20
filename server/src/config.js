// The only module that reads process.env. Values come from server/.env (dotenv) or the real environment.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env'), quiet: true });
const env = process.env;

function required(name, v) {
  if (!v || !v.trim()) {
    console.error(`Thiếu biến môi trường ${name}: đặt nó trong server/.env (xem server/.env.example). Server dừng.`);
    process.exit(1);
  }
  return v;
}

// APP_NOW "2026-10-23T14:00" is Vietnam time unless it carries its own offset.
function appNow(v) {
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v : `${v.length === 16 ? `${v}:00` : v}+07:00`);
  if (Number.isNaN(d.getTime())) {
    console.error(`APP_NOW "${v}" không phải thời điểm hợp lệ (vd. 2026-10-23T14:00). Server dừng.`);
    process.exit(1);
  }
  return d;
}

export const config = {
  port: Number(env.PORT) || 3001,
  databaseUrl: required('DATABASE_URL', env.DATABASE_URL),
  jwtSecret: required('JWT_SECRET', env.JWT_SECRET),
  appNow: appNow(required('APP_NOW', env.APP_NOW)),
  uploadDir: path.resolve(root, required('UPLOAD_DIR', env.UPLOAD_DIR)),
  vnp: {
    url: required('VNP_URL', env.VNP_URL),
    tmnCode: required('VNP_TMN_CODE', env.VNP_TMN_CODE),
    hashSecret: required('VNP_HASH_SECRET', env.VNP_HASH_SECRET),
    returnUrl: required('VNP_RETURN_URL', env.VNP_RETURN_URL),
  },
  smtp: {
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 25,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.MAIL_FROM,
  },
};
