# Trang chủ có ảnh thật và header gọn — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang chủ có ảnh thật có giấy phép, có nút đặt từng gói dẫn thẳng tới form đã điền sẵn, và header hai hàng ở 360.

**Architecture:** Năm ảnh mẫu là file trong server, trả qua route ảnh mẫu đang có (thêm đuôi `.jpg`, giữ `.svg`). Ảnh hero và ảnh dịch vụ là ảnh trang trí trong client. Nút **Đặt gói này** truyền id gói qua `/tu-van?goi=<id>`.

**Tech Stack:** React 19, Vite, Tailwind v4, react-router; Express 5, PostgreSQL 17; `node:test` + `supertest`.

**Spec:** `docs/superpowers/specs/2026-12-25-trang-chu-anh-that-design.md`

## Global Constraints

- Nhánh `ui-trang-chu`. Không merge trước khi có tag `final` của PA#5. Người merge, assistant không merge.
- Không bắt đầu Task 1 khi Duy chưa đồng ý đổi luật ảnh.
- Thứ tự: contract → test đỏ → code. Không sửa hay xóa test cũ. Không thêm dependency. Không sửa `mock/`.
- 360 / 768 / 1280 không cuộn ngang; spacing chỉ 1 2 3 4 6 8 12 16; không arbitrary value; vùng bấm `min-h-11`; tương phản chữ ≥ 4.5:1; một `h1` mỗi màn.
- Hero ≤ 250 KB, mỗi ảnh khác ≤ 150 KB, không EXIF, không nhận ra mặt, không logo.
- Mỗi task một commit, message nói đổi gì và vì sao, không ghi công AI.

## Review Focus

1. Khách chưa đăng nhập bấm **Đặt gói này**: sau đăng nhập vẫn phải tới đúng form với gói đó (Task 3).
2. `?goi=` là id không tồn tại: form mở bình thường, chưa chọn gì, không lỗi (Task 3).
3. Gửi yêu cầu xong form phải trống, không tự điền lại gói từ URL (Task 3).
4. Có bản ghi ảnh mẫu nhưng thiếu file `.jpg`: trả `404` JSON, không phải `500` hay lộ đường dẫn đĩa (Task 2).
5. Tên dài ở 360 ("Hồ Gia Bảo · Lớp 12A3 — đại diện lớp"): tên bị cắt gọn, header vẫn hai hàng (Task 5).

---

### Task 1: Chọn ảnh, ghi nguồn, đổi luật ảnh

**Files:**
- Create: `client/src/assets/img/hero.jpg`, `ky-yeu.jpg`, `tot-nghiep.jpg`, `chan-dung.jpg`
- Create: `server/src/assets/samples/smp-1.jpg` … `smp-5.jpg`
- Modify: `PROTOTYPE.md` (thêm mục `## 7. Nguồn ảnh`), `docs/RULES.md:136`

**Interfaces:**
- Produces: 9 file trên, tỉ lệ 3:2; cạnh dài 1600px cho hero, 1200px cho ảnh còn lại.

- [ ] **Step 1:** Lập danh sách ứng viên: 2 ảnh cho mỗi chỗ, kèm trang nguồn, tác giả, giấy phép, dung lượng. Dự chọn và đồng ý tải.
- [ ] **Step 2:** Tải ảnh vào một thư mục tạm riêng, cắt 3:2, giảm cỡ, xóa EXIF, lưu JPEG vào đúng đường dẫn.
- [ ] **Step 3:** Kiểm tra: `ls -l` đúng giới hạn dung lượng; mở từng ảnh, không nhận ra mặt, không logo.
- [ ] **Step 4:** Ghi bảng nguồn vào `PROTOTYPE.md`: file, tác giả, trang nguồn, giấy phép. Đổi `docs/RULES.md:136` thành: "Ảnh có người: chỉ dùng ảnh có giấy phép, không nhận ra mặt, nguồn ghi trong `PROTOTYPE.md` mục 7. Còn lại dùng minh họa hoặc chữ cái đầu."
- [ ] **Step 5:** Commit.

### Task 2: Ảnh mẫu JPEG qua API

**Files:**
- Modify: `docs/api/02-catalog.md`, `docs/api/11-files.md` (kèm dòng `## Changes`)
- Create: `server/test/samples.test.js`
- Modify: `server/src/routes/files.js`, `server/src/routes/catalog.js:65`, `server/src/db/seed-data.json` (`title`, `alt` của 5 ảnh mẫu)

**Interfaces:**
- Consumes: `server/src/assets/samples/<id>.jpg` từ Task 1.
- Produces: `sample.imageUrl = "/api/files/samples/<id>.jpg"`; `GET /api/files/samples/:file` nhận `smp-<số>.jpg` và `smp-<số>.svg`.

- [ ] **Step 1:** Sửa contract: `imageUrl` là `.jpg`; route nhận thêm `.jpg` trả `image/jpeg`; `.svg` giữ nguyên; thiếu file → `404 NOT_FOUND`. Cập nhật ví dụ `title`, `alt` và câu "không phải ảnh người thật".
- [ ] **Step 2:** Viết test:

```js
test('samples: every imageUrl is a JPEG served with nosniff', async () => {
  const { samples } = (await api().get('/api/samples')).body;
  assert.equal(samples.length, 5);
  for (const s of samples) {
    assert.equal(s.imageUrl, `/api/files/samples/${s.id}.jpg`);
    assert.doesNotMatch(s.alt, /Hình minh họa/);
    const img = await api().get(s.imageUrl);
    assert.equal(img.status, 200, s.id);
    assert.match(img.headers['content-type'], /^image\/jpeg/);
    assert.equal(img.headers['x-content-type-options'], 'nosniff');
    assert.deepEqual([...img.body.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  }
});

test('samples: bad names and a row without a file get 404 JSON', async () => {
  await pool.query(`INSERT INTO samples VALUES ('smp-99', 'svc-ky-yeu', 'x', 'x', 99)`);
  for (const f of ['smp-99.jpg', 'smp-12345.jpg', 'smp-1.png', '..%2Fsmp-1.jpg', '..%2F..%2Fapp.js']) {
    const res = await api().get(`/api/files/samples/${f}`);
    assert.equal(res.status, 404, f);
    assert.equal(res.body.error.code, 'NOT_FOUND', f);
    assert.doesNotMatch(res.text, /assets|ENOENT/, f);
  }
});
```

- [ ] **Step 3:** Chạy `cd server && node --test test/samples.test.js`. Mong đợi: test 1 đỏ vì `imageUrl` còn là `.svg`.
- [ ] **Step 4:** Sửa code. Tên file trên đĩa ghép từ `id` đọc trong database, không từ `:file`. Đọc bằng `fs.readFile`; lỗi `ENOENT` → `notFound('Không có ảnh này.')`.
- [ ] **Step 5:** Chạy `npm test`. Mong đợi: tất cả pass, gồm cả test `.svg` cũ trong `contract.test.js`.
- [ ] **Step 6:** Commit contract, rồi commit test cùng code.

### Task 3: Form yêu cầu nhận gói từ đường dẫn

**Files:**
- Modify: `client/src/pages/TuVan.jsx`, `client/src/components/tu-van/RequestForm.jsx`

**Interfaces:**
- Produces: `/tu-van?goi=<packageId>`; `RequestForm({ conversationId, onSent, initialPackageId })`, `initialPackageId: string | null`.

- [ ] **Step 1:** `TuVan` đọc `goi` bằng `useSearchParams` và truyền xuống. Khi danh sách dịch vụ tải xong, tìm dịch vụ chứa gói đó rồi điền `serviceId` và `packageId`. Không tìm thấy thì để trống.
- [ ] **Step 2:** Có gói hợp lệ thì cuộn tới form một lần bằng `scrollToId('yeu-cau')`. Gửi thành công thì form trống và bỏ `goi` khỏi URL (`replace: true`).
- [ ] **Step 3:** Kiểm tra bằng Chrome trên bản build, app tạm: (a) `linh` mở `/#/tu-van?goi=pkg-tn-premium` thấy đúng dịch vụ và gói; (b) khách mở link đó, đăng nhập, vẫn thấy gói; (c) `goi=khong-co` thì form trống, không có lỗi console; (d) gửi xong form trống, tải lại trang vẫn trống.
- [ ] **Step 4:** `npm run lint`, `format:check`, `build` xanh. Commit.

### Task 4: Trang chủ

**Files:**
- Modify: `client/src/components/dich-vu/Hero.jsx`, `ServiceSections.jsx`, `client/src/components/ui.jsx`, `client/src/components/layout.jsx` (câu trong footer)

**Interfaces:**
- Consumes: ảnh Task 1, `imageUrl` Task 2, `/tu-van?goi=` Task 3.
- Produces: `VARIANTS.gold` trong `ui.jsx`: nền `gold-light`, chữ `ink`, dùng cho nút chính trên nền tối.

- [ ] **Step 1:** Hero hai cột ở `xl:`. **Đặt lịch** (`gold`, tới `/tu-van`) hiện cho khách vãng lai và `customer`; **Xem gói chụp** (`light`) hiện cho mọi người. Ảnh hero có `width`, `height`, `alt` tả ảnh, `fetchPriority="high"`.
- [ ] **Step 2:** Ảnh dịch vụ lấy theo `service.id` từ một bảng trong client, `alt=""`, `loading="lazy"`. Dịch vụ không có trong bảng thì thẻ hiện bình thường, không ảnh.
- [ ] **Step 3:** Mỗi gói có `ButtonLink` kiểu `outline` chữ **Đặt gói này**, `to={'/tu-van?goi=' + p.id}`, có tên gói cho trình đọc màn hình (`sr-only`). Ẩn với admin, nhân viên, superadmin.
- [ ] **Step 4:** Ảnh mẫu: 2 cột ở 360, 4 cột từ 768; ảnh đầu chiếm 2 cột và 2 hàng. Dùng `object-cover`, `loading="lazy"`. Đổi câu giới thiệu và câu footer theo spec.
- [ ] **Step 5:** Chụp 360, 768, 1280 cho khách vãng lai, `linh`, `thao`. Mong đợi: không cuộn ngang, mọi ảnh tải được, tương phản nút `gold` ≥ 4.5:1.
- [ ] **Step 6:** Gate client xanh. Commit.

### Task 5: Header hai hàng ở 360

**Files:**
- Modify: `client/src/components/layout.jsx`, `client/src/auth/roles.js`

**Interfaces:**
- Produces: link trong `ROLE_LINKS` có thêm `short?: string`, hiện dưới 768. "Chat với studio" có `short: 'Chat'`.

- [ ] **Step 1:** Hàng 1 không xuống dòng: logo, avatar, tên (`min-w-0 truncate`), Đăng xuất. Tên vai trò ẩn dưới 768. Hàng 2: `gap-x-4`, không xuống dòng.
- [ ] **Step 2:** Đo ở 360 cho cả 4 vai trò và `customer2` (tên dài). Mong đợi: header ≤ 120px, `scrollWidth` bằng `clientWidth`, mọi link cao ≥ 44px.
- [ ] **Step 3:** Đo lại ở 768 và 1280: header vẫn một hàng như cũ. Gate client xanh. Commit.

### Task 6: Kiểm tra cuối và hồ sơ

**Files:**
- Modify: `PROTOTYPE.md` (mục 4 và 5: dòng ảnh hero và ảnh mẫu), `FRONTEND.md` (route `/tu-van`), `brief.md`, `AI-LOG.md`

- [ ] **Step 1:** Chạy 6 lệnh gate trong `CLAUDE.md`. Mong đợi: tất cả exit 0.
- [ ] **Step 2:** Trên database tạm mới seed, đi từ trang chủ → **Đặt gói này** → đăng nhập → gửi yêu cầu → admin thấy yêu cầu đó.
- [ ] **Step 3:** Cập nhật tài liệu. Ghi prompt nguyên văn vào `brief.md`; nháp `AI-LOG.md` để Dự duyệt rồi mới ghi. Commit riêng.
- [ ] **Step 4:** Đợi tag `final` của PA#5, cập nhật nhánh theo `main` bằng merge (không rebase), push và mở PR để Duy duyệt. Báo Duy chạy lại `npm run seed` ở máy, vì `title` và `alt` ảnh mẫu đã đổi; lệnh này xóa dữ liệu ở máy đó.
