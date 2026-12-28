// npm run seed: drop and recreate every table (schema.sql), load the story's starting data (seed-data.json),
// and write the seed's preview images into UPLOAD_DIR. Running it again gives the same state.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { tx } from './pool.js';
import { config } from '../config.js';
import { pricing } from '../services/money.js';
import { previewPng } from '../services/images.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(dir, 'seed-data.json'), 'utf8'));
const schema = fs.readFileSync(path.join(dir, 'schema.sql'), 'utf8');
const STORED = /^[0-9a-f]{32}\.(jpg|png|webp)$/;

const hashes = {}; // bcrypt is slow on purpose; tests seed many times in one process
const hash = async (pw) => (hashes[pw] ??= await bcrypt.hash(pw, 10));

export async function seed() {
  fs.mkdirSync(config.uploadDir, { recursive: true });
  // Only server-made names are removed: a mistaken UPLOAD_DIR never loses other files.
  for (const f of fs.readdirSync(config.uploadDir)) if (STORED.test(f)) fs.rmSync(path.join(config.uploadDir, f));

  await tx(async (db) => {
    await db.query(schema);
    const ins = async (sql, ...rows) => {
      for (const r of rows) await db.query(sql, r);
    };

    for (const u of data.users) {
      await db.query(
        'INSERT INTO users (id, name, role, email, password_hash, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
        [u.id, u.name, u.role, u.email.toLowerCase(), u.password ? await hash(u.password) : null, u.createdAt],
      );
    }
    await ins('INSERT INTO counters (name, value) VALUES ($1,$2)', ...Object.entries(data.counters));
    const s = data.settings;
    await db.query('INSERT INTO settings VALUES (1,$1,$2,$3,$4)', [
      s.openingHours.open,
      s.openingHours.close,
      s.reminderHoursBefore,
      s.updatedAt,
    ]);

    await ins(
      'INSERT INTO services VALUES ($1,$2,$3,$4,$5)',
      ...data.services.map((x, i) => [x.id, x.name, x.description, x.priceUnit, i]),
    );
    await ins(
      'INSERT INTO packages VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      ...data.services.flatMap((x) =>
        x.packages.map((p, i) => [
          p.id,
          x.id,
          p.name,
          p.price,
          p.durationMinutes,
          p.editedPhotos,
          JSON.stringify(p.includes),
          i,
          p.description,
        ]),
      ),
    );
    await ins(
      'INSERT INTO extras VALUES ($1,$2,$3,$4,$5,$6)',
      ...data.extras.map((x, i) => [x.id, x.name, x.price, x.durationMinutes, x.description, i]),
    );
    await ins(
      'INSERT INTO samples VALUES ($1,$2,$3,$4,$5)',
      ...data.samples.map((x, i) => [x.id, x.serviceId, x.title, x.alt, i]),
    );
    await ins(
      'INSERT INTO reviews VALUES ($1,$2,$3,$4,$5,$6)',
      ...data.reviews.map((x) => [x.id, x.authorName, x.serviceId, x.rating, x.text, x.createdAt]),
    );
    await ins('INSERT INTO staff VALUES ($1,$2,$3)', ...data.staff.map((x, i) => [x.id, x.skill, i]));
    await ins('INSERT INTO rooms VALUES ($1,$2,$3)', ...data.rooms.map((x, i) => [x.id, x.name, i]));
    await ins(
      'INSERT INTO busy_blocks (date, resource_id, start_time, end_time, label, activity) VALUES ($1,$2,$3,$4,$5,$6)',
      ...data.busy.map((b) => [b.date, b.resourceId, b.start, b.end, b.label, b.activity]),
    );

    for (const c of data.conversations) {
      await db.query('INSERT INTO conversations VALUES ($1,$2,$3,$4)', [c.id, c.customerId, c.status, c.topic]);
      for (const m of c.messages) {
        await db.query(
          'INSERT INTO messages (id, conversation_id, type, sender_id, text, sent_at, request_details) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [m.id, c.id, m.type, m.senderId, m.text, m.sentAt, m.requestDetails && JSON.stringify(m.requestDetails)],
        );
      }
    }
    for (const b of data.bookings) {
      const {
        rows: [pkg],
      } = await db.query('SELECT name, price, duration_minutes, edited_photos FROM packages WHERE id = $1', [
        b.packageId,
      ]);
      const m = pricing(pkg.price, b.quantity);
      await db.query(
        `INSERT INTO bookings (id, status, customer_id, conversation_id, proposal_id, package_id, shoot_type, quantity, date,
          makeup, shoot, extras, price, deposit, remaining, paid_amount, created_at,
          package_name, duration_minutes, edited_photos) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
        [
          b.id,
          b.status,
          b.customerId,
          b.conversationId,
          b.proposalId,
          b.packageId,
          b.shootType,
          b.quantity,
          b.date,
          b.makeup && JSON.stringify(b.makeup),
          JSON.stringify(b.shoot),
          JSON.stringify(b.extras),
          m.price,
          m.deposit,
          m.remaining,
          b.paidAmount,
          b.createdAt,
          pkg.name,
          pkg.duration_minutes,
          pkg.edited_photos,
        ],
      );
    }
    await ins(
      'INSERT INTO jobs VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
      ...data.jobs.map((j) => [
        j.id,
        j.bookingId,
        j.staffId,
        j.task,
        j.title,
        j.date,
        j.start,
        j.end,
        j.place,
        j.status,
        j.updatedAt,
      ]),
    );
    await ins(
      'INSERT INTO reminders VALUES ($1,$2,$3,$4,$5,$6,$7)',
      ...data.reminders.map((r) => [
        r.id,
        r.bookingId,
        JSON.stringify(r.milestone),
        r.sendAt,
        r.emailStatus,
        r.sentAt,
        r.text,
      ]),
    );

    for (const [i, p] of data.photos.entries()) {
      const storage = `${String(i + 1).padStart(32, '0')}.png`; // fixed names: the same state on every seed
      fs.writeFileSync(path.join(config.uploadDir, storage), previewPng(i));
      await db.query(
        'INSERT INTO photos (id, booking_id, name, storage_name, mime, uploaded_by, uploaded_at) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [p.id, p.bookingId, p.name, storage, 'image/png', p.uploadedBy, p.uploadedAt],
      );
    }
  });
}
