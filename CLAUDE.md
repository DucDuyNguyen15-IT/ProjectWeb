# CLAUDE.md — luật dự án GradStudio

Nhóm: Nguyễn Đức Duy (24120294) · Nguyễn Thành Dự (24120288) — CSC13008.
Mọi assistant và thành viên đều theo file này. Không tự sửa nó khi nhóm chưa đồng ý.
**Luật chi tiết: `docs/RULES.md`.** Đọc mục liên quan (Contract, Front-end, Server, Design, "Xong") trước khi sửa phần đó.

## Dự án

Web đặt lịch chụp ảnh tốt nghiệp, luồng G1–G11, 4 vai trò: khách hàng, admin, nhân viên, superadmin.

- `client/`: React, Vite, Tailwind CSS v4, `react-router` (`HashRouter`). JavaScript, không TypeScript.
- `server/`: Node 22, Express 5, PostgreSQL 17 qua `pg` (SQL viết tay), JWT, VNPay sandbox. Test: `node:test` + `supertest`.
- `docs/api/`: contract, nguồn sự thật của API. `mock/`: mock của PA#3.

## Lệnh

```bash
cd server && npm ci --ignore-scripts && cp .env.example .env   # rồi điền .env, xem BACKEND.md §2
cd server && npm run seed && npm start                         # API, cổng 3001; seed XÓA mọi bảng
cd client && npm ci --ignore-scripts && npm run dev
cd client && npm run build && npx vite preview                 # bản build, cổng 4173
```

**Gate** (CI chạy đúng các lệnh này ở mỗi push; chạy hết trước khi push):

```bash
cd client && npm run format:check
cd client && npm run lint
cd client && npm run build
cd server && npm run format:check
cd server && npm run lint
cd server && npm test                                          # cần PostgreSQL, DB rỗng
```

## Quy ước

- Thứ tự: contract → test đỏ → code. Đổi contract thì thêm một dòng vào `## Changes` của file đó.
- Test tấn công phải kiểm tra dữ liệu xấu đã tới server nguyên vẹn.
- Query trong transaction chạy tuần tự, không `Promise.all` trên một client.
- Thiếu endpoint hay field: dừng lại và báo, không tự bịa.
- Client chỉ gọi `/api/...` qua `client/src/api/`. Mỗi màn có dữ liệu có đủ: đang tải, lỗi kèm **Thử lại**, rỗng.
- Server tính tiền, trạng thái và quyền; vai trò lấy từ token, không từ body.
- `server/src/config.js` là nơi duy nhất đọc `process.env`.
- Giao diện: mobile first (360 / 768 / 1280), spacing 1 2 3 4 6 8 12 16, không arbitrary value.
- Mỗi thay đổi một commit, message nói đổi gì và vì sao. Ai làm người đó commit. Không ghi công AI.
- `brief.md` giữ prompt nguyên văn. Assistant soạn nháp `AI-LOG.md`, người duyệt rồi mới ghi; không sửa mục cũ.

## NEVER

- Commit `.env`, `marking.env` hay secret; đặt giá trị mặc định cho secret.
- Sửa, xóa, `.skip`, `.only` một test, hay sửa contract hoặc seed, để test pass. Gặp thì dừng và báo.
- Gọi cổng thanh toán ngoài VNPay sandbox; tin kết quả thanh toán chưa kiểm tra chữ ký.
- Ghép dữ liệu request vào SQL; mở CORS; tin tên file người dùng gửi lên.
- Làm gate xanh bằng cách nới nó: `eslint-disable`, tắt rule, `continue-on-error`. Sửa code, hoặc dừng và báo.
- Assistant tự merge hay push vào `main`, chạy `npm run seed` hay `npm run reminders` ngoài DB và SMTP ở máy, khi người chưa yêu cầu rõ việc đó.
- Thêm dependency, hay package có install script, khi chưa hỏi nhóm.
- Sửa `docs/api/` hay `mock/` khi không được yêu cầu.
- Viết cứng dữ liệu luồng chính trong client.
- Sửa tay hay commit `client/dist/`, `node_modules/`.
