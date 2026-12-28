-- GradStudio schema (PostgreSQL 17). npm run seed drops and recreates everything, so it is idempotent.
-- Dates are 'YYYY-MM-DD' text and times 'HH:mm' text (Vietnam time), as in docs/api/README.md.
DROP TABLE IF EXISTS refresh_tokens, sessions, reminders, jobs, photos, payments, bookings, messages, proposals, conversations,
  busy_blocks, rooms, staff, reviews, samples, extras, packages, services, settings, counters, users CASCADE;

CREATE TABLE users (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  role          text NOT NULL CHECK (role IN ('customer', 'admin', 'staff', 'superadmin')),
  email         text NOT NULL UNIQUE,            -- stored lower-case
  password_hash text,                             -- bcryptjs; NULL = cannot sign in
  phone         text,                             -- 0xxxxxxxxx, added by the customer
  token_version integer NOT NULL DEFAULT 0,       -- +1 when the password changes: older tokens stop working
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- One row per sign-in on the web. Deleting it signs that browser out.
CREATE TABLE sessions (
  id         uuid PRIMARY KEY,
  user_id    text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX ON sessions (user_id);
CREATE TABLE refresh_tokens (
  hash        text PRIMARY KEY,                   -- SHA-256; the token itself is only in the browser's cookie
  session_id  uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  replaced_at timestamptz                         -- used once; used again later = stolen, the session is deleted
);
CREATE INDEX ON refresh_tokens (session_id);

CREATE TABLE counters (name text PRIMARY KEY, value integer NOT NULL);

CREATE TABLE settings (
  id                    integer PRIMARY KEY CHECK (id = 1),
  open_time             text NOT NULL,
  close_time            text NOT NULL,
  reminder_hours_before integer NOT NULL CHECK (reminder_hours_before BETWEEN 1 AND 168),
  updated_at            timestamptz NOT NULL
);

CREATE TABLE services (
  id text PRIMARY KEY, name text NOT NULL, description text NOT NULL, price_unit text NOT NULL, sort integer NOT NULL
);
CREATE TABLE packages (
  id text PRIMARY KEY, service_id text NOT NULL REFERENCES services(id), name text NOT NULL,
  price integer NOT NULL, duration_minutes integer NOT NULL, edited_photos integer NOT NULL,
  includes jsonb NOT NULL, sort integer NOT NULL,
  description text NOT NULL                       -- what the shoot is like, written by the admin
);
CREATE TABLE extras (
  id text PRIMARY KEY, name text NOT NULL, price integer NOT NULL, duration_minutes integer NOT NULL,
  description text NOT NULL, sort integer NOT NULL
);
CREATE TABLE samples (
  id text PRIMARY KEY, service_id text NOT NULL REFERENCES services(id), title text NOT NULL, alt text NOT NULL, sort integer NOT NULL
);
CREATE TABLE reviews (
  id text PRIMARY KEY, author_name text NOT NULL, service_id text NOT NULL REFERENCES services(id),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5), text text NOT NULL, created_at timestamptz NOT NULL
);

-- Resources: staff (same id as their account) and rooms; busy_blocks = fixed busy time that is not a booking.
CREATE TABLE staff (id text PRIMARY KEY REFERENCES users(id), skill text NOT NULL CHECK (skill IN ('makeup', 'photo')), sort integer NOT NULL);
CREATE TABLE rooms (id text PRIMARY KEY, name text NOT NULL, sort integer NOT NULL);
CREATE TABLE busy_blocks (
  id serial PRIMARY KEY, date text NOT NULL, resource_id text NOT NULL,
  start_time text NOT NULL, end_time text NOT NULL, label text NOT NULL, activity text NOT NULL
);

CREATE TABLE conversations (
  id text PRIMARY KEY,
  customer_id text NOT NULL UNIQUE REFERENCES users(id),   -- one conversation per customer
  status text NOT NULL CHECK (status IN ('Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành')),
  topic text NOT NULL
);
CREATE TABLE proposals (
  id text PRIMARY KEY, conversation_id text NOT NULL REFERENCES conversations(id),
  date text NOT NULL, makeup jsonb, shoot jsonb NOT NULL,          -- {start,end,staffId,staffName[,roomId,roomName]}
  status text NOT NULL CHECK (status IN ('Chờ khách trả lời', 'Đã đồng ý', 'Đã từ chối')),
  created_at timestamptz NOT NULL
);
CREATE TABLE messages (
  seq bigserial PRIMARY KEY, id text NOT NULL UNIQUE, conversation_id text NOT NULL REFERENCES conversations(id),
  type text NOT NULL CHECK (type IN ('text', 'request', 'proposal')), sender_id text NOT NULL REFERENCES users(id),
  text text NOT NULL, sent_at timestamptz NOT NULL, request_details jsonb, proposal_id text REFERENCES proposals(id)
);

CREATE TABLE bookings (
  id text PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy')),
  customer_id text NOT NULL REFERENCES users(id),
  conversation_id text REFERENCES conversations(id),
  proposal_id text UNIQUE REFERENCES proposals(id),               -- one booking per agreed proposal (R2)
  package_id text NOT NULL REFERENCES packages(id),
  package_name text NOT NULL, duration_minutes integer NOT NULL, edited_photos integer NOT NULL, -- as booked: packages can be edited
  shoot_type text NOT NULL, quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 200),
  date text NOT NULL, makeup jsonb, shoot jsonb NOT NULL, extras jsonb NOT NULL,
  price integer NOT NULL, deposit integer NOT NULL, remaining integer NOT NULL,   -- computed by the server (R3)
  paid_amount integer NOT NULL DEFAULT 0,
  final_link text, note text, cancel_reason text,
  selected_photo_ids jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL
);

CREATE TABLE payments (
  id text PRIMARY KEY, booking_id text NOT NULL REFERENCES bookings(id),
  type text NOT NULL CHECK (type IN ('deposit', 'remaining')), amount integer NOT NULL,
  status text NOT NULL CHECK (status IN ('Chờ thanh toán', 'Thành công', 'Thất bại')),
  failure_reason text, gateway_ref text NOT NULL UNIQUE, gateway_transaction_no text,
  result_key text,                                                -- the verified gateway result applied (R8 replay check)
  created_at timestamptz NOT NULL, processed_at timestamptz
);

CREATE TABLE jobs (
  id text PRIMARY KEY, booking_id text NOT NULL REFERENCES bookings(id), staff_id text NOT NULL REFERENCES users(id),
  task text NOT NULL CHECK (task IN ('makeup', 'photo', 'edit')), title text NOT NULL,
  date text NOT NULL, start_time text, end_time text, place text NOT NULL,
  status text NOT NULL CHECK (status IN ('Chưa bắt đầu', 'Đang làm', 'Đã xong')), updated_at timestamptz NOT NULL
);

CREATE TABLE reminders (
  id text PRIMARY KEY, booking_id text NOT NULL REFERENCES bookings(id),
  milestone jsonb NOT NULL, send_at timestamptz NOT NULL,
  email_status text NOT NULL CHECK (email_status IN ('Chờ gửi', 'Đã gửi', 'Đã hủy')),
  sent_at timestamptz, text text NOT NULL
);

CREATE TABLE photos (
  seq bigserial PRIMARY KEY, id text NOT NULL UNIQUE, booking_id text NOT NULL REFERENCES bookings(id),
  name text NOT NULL,                     -- original name, display only
  storage_name text NOT NULL UNIQUE,      -- server-made file name inside UPLOAD_DIR
  mime text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  uploaded_by text NOT NULL REFERENCES users(id), uploaded_at timestamptz NOT NULL
);
