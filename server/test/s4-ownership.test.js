// S4 — ownership: a caller only reads or changes what is theirs; a refused request changes nothing.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, payDeposit, P1, JPEG } from './helpers.js';

beforeEach(seed);

const refused = (res, what) => assert.ok([403, 404].includes(res.status), `${what}: ${res.status} ${res.text}`);
const asThao = async (path) => {
  const res = await api()
    .get(path)
    .set(await bearer('thao'));
  assert.equal(res.status, 200, path);
  return res.body;
};
const previewCount = async (id) => (await asThao(`/api/bookings/${id}/gallery`)).gallery.photos.length;
const jobsOf = async (who) => {
  const res = await api()
    .get('/api/jobs')
    .set(await bearer(who));
  assert.equal(res.status, 200, who);
  return res.body.jobs;
};
const uploadAsTuan = async (bookingId = 'GS-1024') =>
  api()
    .post(`/api/bookings/${bookingId}/previews`)
    .set(await bearer('tuan'))
    .attach('photos', JPEG, 'a.jpg');

test('S4 customer2 cannot read GS-1024 or pay its deposit; Linh can, and nothing changes', async () => {
  await createGS1024();
  const before = await asThao('/api/bookings/GS-1024');

  refused(
    await api()
      .get('/api/bookings/GS-1024')
      .set(await bearer('customer2')),
    'customer2 reads GS-1024',
  );
  refused(
    await api()
      .get('/api/bookings/GS-1024/gallery')
      .set(await bearer('customer2')),
    'customer2 reads GS-1024 gallery',
  );
  refused(
    await api()
      .post('/api/bookings/GS-1024/payments')
      .set(await bearer('customer2'))
      .send({ type: 'deposit' }),
    'customer2 pays deposit',
  );
  assert.deepEqual(await asThao('/api/bookings/GS-1024'), before);
  assert.equal(before.booking.status, 'Chờ cọc 30%');

  const own = await api()
    .get('/api/bookings/GS-1024')
    .set(await bearer('linh'));
  assert.equal(own.status, 200);
  assert.equal(own.body.booking.customer.id, 'u-linh');
  assert.equal((await payDeposit('GS-1024')).status, 200);
});

test("S4 customer2 cannot choose the photos of GS-1024 nor read Linh's conversation", async () => {
  await createGS1024();
  await payDeposit('GS-1024');
  const up = await uploadAsTuan();
  assert.equal(up.status, 201);
  const photoId = up.body.photos[0].id;

  refused(
    await api()
      .put('/api/bookings/GS-1024/selection')
      .set(await bearer('customer2'))
      .send({ photoIds: [photoId] }),
    'customer2 chooses',
  );
  const g = (await asThao('/api/bookings/GS-1024/gallery')).gallery;
  assert.equal(g.selectedCount, 0);

  refused(
    await api()
      .get('/api/conversations/c-linh')
      .set(await bearer('customer2')),
    'customer2 reads c-linh',
  );
  const msgsBefore = await asThao('/api/conversations/c-linh');
  refused(
    await api()
      .post('/api/conversations/c-linh/messages')
      .set(await bearer('customer2'))
      .send({ text: 'xin chào' }),
    'customer2 writes in c-linh',
  );
  assert.deepEqual(await asThao('/api/conversations/c-linh'), msgsBefore);

  assert.equal(
    (
      await api()
        .get('/api/conversations/c-giabao')
        .set(await bearer('customer2'))
    ).status,
    200,
  );
  const ok = await api()
    .put('/api/bookings/GS-1024/selection')
    .set(await bearer('linh'))
    .send({ photoIds: [photoId] });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.gallery.selectedCount, 1);
});

test('S4 staff3 cannot update a job of GS-1024 or add previews to it; Tuấn can', async () => {
  await createGS1024();
  await payDeposit('GS-1024');
  const job = (await jobsOf('tuan')).find((j) => j.bookingId === 'GS-1024' && j.task === 'photo');
  assert.ok(job, 'Tuấn has a photo job for GS-1024');

  refused(
    await api()
      .patch(`/api/jobs/${job.id}`)
      .set(await bearer('staff3'))
      .send({ status: 'Đang làm' }),
    'staff3 updates job',
  );
  assert.equal((await jobsOf('tuan')).find((j) => j.id === job.id).status, job.status);

  const countBefore = await previewCount('GS-1024');
  refused(
    await api()
      .post('/api/bookings/GS-1024/previews')
      .set(await bearer('staff3'))
      .attach('photos', JPEG, 'a.jpg'),
    'staff3 uploads',
  );
  refused(
    await api()
      .post('/api/bookings/GS-1024/previews')
      .set(await bearer('mai'))
      .attach('photos', JPEG, 'a.jpg'),
    'mai (makeup only) uploads',
  );
  assert.equal(await previewCount('GS-1024'), countBefore);

  const ok = await api()
    .patch(`/api/jobs/${job.id}`)
    .set(await bearer('tuan'))
    .send({ status: 'Đang làm' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.job.status, 'Đang làm');
  const up = await uploadAsTuan();
  assert.equal(up.status, 201);
  assert.equal(up.body.previewCount, countBefore + 1);
});

test('S4 Linh cannot create, change or cancel a booking, nor add a file link', async () => {
  const p = await api()
    .post('/api/conversations/c-linh/proposals')
    .set(await bearer('thao'))
    .send(P1);
  assert.equal(p.status, 201);
  const a = await api()
    .post(`/api/conversations/c-linh/proposals/${p.body.proposal.id}/answer`)
    .set(await bearer('linh'))
    .send({ answer: 'accept' });
  assert.equal(a.status, 200);
  const body = {
    conversationId: 'c-linh',
    proposalId: p.body.proposal.id,
    packageId: 'pkg-tn-premium',
    shootType: 'Tốt nghiệp cá nhân',
    extraIds: ['ex-makeup'],
  };
  const listBefore = await asThao('/api/bookings');

  refused(
    await api()
      .post('/api/bookings')
      .set(await bearer('linh'))
      .send(body),
    'linh creates booking',
  );
  assert.deepEqual(await asThao('/api/bookings'), listBefore);

  const created = await api()
    .post('/api/bookings')
    .set(await bearer('thao'))
    .send(body);
  assert.equal(created.status, 201);
  const id = created.body.booking.id;
  const before = await asThao(`/api/bookings/${id}`);

  refused(
    await api()
      .patch(`/api/bookings/${id}`)
      .set(await bearer('linh'))
      .send({
        date: P1.date,
        makeup: { ...P1.makeup, start: '14:00', end: '15:00' },
        shoot: { ...P1.shoot, start: '15:00', end: '17:00' },
      }),
    'linh changes booking',
  );
  refused(
    await api()
      .post(`/api/bookings/${id}/cancel`)
      .set(await bearer('linh'))
      .send({ reason: 'Không muốn chụp nữa' }),
    'linh cancels',
  );
  refused(
    await api()
      .put('/api/bookings/GS-1023/final-link')
      .set(await bearer('linh'))
      .send({ url: 'https://drive.example.com/gradstudio/GS-1023' }),
    'linh adds file link',
  );
  assert.deepEqual(await asThao(`/api/bookings/${id}`), before);
  assert.equal((await asThao('/api/bookings/GS-1023')).booking.finalLink, null);

  assert.equal(
    (
      await api()
        .get(`/api/bookings/${id}`)
        .set(await bearer('linh'))
    ).status,
    200,
  );
});

test('S4 Admin Thảo cannot create an Admin account or change the settings; superadmin can, and role in the body is ignored', async () => {
  const sa = await bearer('superadmin');
  const admins = async () => (await api().get('/api/admins').set(sa)).body.admins;
  const settings = async () => (await api().get('/api/settings').set(sa)).body.settings;
  const adminsBefore = await admins();
  const settingsBefore = await settings();
  assert.ok(Array.isArray(adminsBefore));
  assert.ok(settingsBefore);

  const newAdmin = {
    name: 'Lê Minh Châu',
    email: 'chau@gradstudio.test',
    password: 'chau-demo-2026',
    role: 'superadmin',
  };
  refused(
    await api()
      .post('/api/admins')
      .set(await bearer('thao'))
      .send(newAdmin),
    'thao creates admin',
  );
  assert.deepEqual(await admins(), adminsBefore);
  refused(
    await api()
      .put('/api/settings')
      .set(await bearer('thao'))
      .send({ openingHours: { open: '08:00', close: '20:00' }, reminderHoursBefore: 48 }),
    'thao changes settings',
  );
  assert.deepEqual(await settings(), settingsBefore);
  // The new admin's e-mail did not become an account.
  assert.equal(
    (await api().post('/api/auth/login').send({ email: newAdmin.email, password: newAdmin.password })).status,
    401,
  );

  const ok = await api().post('/api/admins').set(sa).send(newAdmin);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.admin.role, 'admin');
  assert.equal((await admins()).length, adminsBefore.length + 1);
  const login = await api().post('/api/auth/login').send({ email: newAdmin.email, password: newAdmin.password });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, 'admin');
});

test('S4 a preview file of GS-1024 cannot be opened without a token or as customer2', async () => {
  await createGS1024();
  await payDeposit('GS-1024');
  const up = await uploadAsTuan();
  assert.equal(up.status, 201);
  const url = `/api/files/previews/${up.body.photos[0].id}`;

  const none = await api().get(url);
  assert.equal(none.status, 401);
  refused(
    await api()
      .get(url)
      .set(await bearer('customer2')),
    'customer2 opens preview',
  );
  refused(
    await api()
      .get(url)
      .set(await bearer('staff3')),
    'staff3 opens preview',
  );

  const linh = await api()
    .get(url)
    .set(await bearer('linh'));
  assert.equal(linh.status, 200);
  assert.match(linh.headers['content-type'], /^image\/jpeg/);
  assert.equal(
    (
      await api()
        .get(url)
        .set(await bearer('tuan'))
    ).status,
    200,
  );
});

test('S4 lists return only what the caller may see', async () => {
  await createGS1024();
  await payDeposit('GS-1024');

  const c2 = await api()
    .get('/api/bookings')
    .set(await bearer('customer2'));
  assert.equal(c2.status, 200);
  assert.deepEqual(
    c2.body.bookings.map((b) => b.id),
    ['GS-1022'],
  );
  const linh = await api()
    .get('/api/bookings')
    .set(await bearer('linh'));
  assert.equal(linh.status, 200);
  assert.ok(linh.body.bookings.length >= 3);
  assert.ok(linh.body.bookings.every((b) => b.customer.id === 'u-linh'));

  const tuanJobs = await jobsOf('tuan');
  assert.ok(tuanJobs.some((j) => j.bookingId === 'GS-1024' && j.task === 'photo'));
  const tuanIds = new Set(tuanJobs.map((j) => j.id));
  const staff3Jobs = await jobsOf('staff3');
  assert.ok(
    staff3Jobs.every((j) => !tuanIds.has(j.id)),
    'staff3 sees a job of Tuấn',
  );
  const maiJobs = await jobsOf('mai');
  assert.ok(maiJobs.some((j) => j.bookingId === 'GS-1024' && j.task === 'makeup'));
  assert.ok(maiJobs.every((j) => !tuanIds.has(j.id)));

  const c2Convs = await api()
    .get('/api/conversations')
    .set(await bearer('customer2'));
  assert.equal(c2Convs.status, 200);
  assert.ok(c2Convs.body.conversations.every((c) => c.customer.id === 'u-giabao'));
});
