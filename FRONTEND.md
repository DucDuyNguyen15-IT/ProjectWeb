# GradStudio — FRONTEND (PA#3)

## 1. Team

| Họ tên | MSSV |
|---|---|
| Nguyễn Đức Duy | 24120294 |
| Nguyễn Thành Dự | 24120184 |

## 2. How to run it

```bash
node mock/server.mjs              # mock API, cổng 3001 (PORT để đổi; MOCK_MODE=normal|slow|error|empty)
cd client
npm ci
npm run dev                       # http://localhost:5173
npm run build && npx vite preview # xem bản build, /api vẫn chuyển tới mock
```

## 3. Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| linh | customer | linh@gradstudio.test | linh-demo |
| thao | admin | thao@gradstudio.test | thao-demo |
| mai | staff | mai@gradstudio.test | mai-demo |
| tuan | staff | tuan@gradstudio.test | tuan-demo |
| superadmin | superadmin | superadmin@gradstudio.test | superadmin-demo |

## 4. Routes

Mọi route dạng `/#/…` (HashRouter). Route bảo vệ: chưa đăng nhập → `/#/dang-nhap`, đăng nhập xong quay lại đúng trang đang mở; sai vai trò → màn "Không có quyền"; đường dẫn lạ → 404.

| Route | Vai trò | Bước | Màn hình | Endpoint |
|---|---|---|---|---|
| `/` | mọi người | G1 | Trang chủ: gói chụp, dịch vụ thêm, ảnh mẫu, đánh giá; nút chat theo vai trò | `GET /api/services`, `/api/extras`, `/api/samples`, `/api/reviews` |
| `/dang-nhap` | khách vãng lai | G2 | Đăng nhập; đã đăng nhập thì chuyển về trang đang mở hoặc trang chủ của vai trò | `POST /api/auth/login` |
| `/tai-khoan` | customer | G2 | Trang chủ của khách | (user từ `GET /api/auth/me`) |
| `/tu-van` | customer | G3, G6 | Chat với studio, gửi yêu cầu đặt lịch, đồng ý / từ chối đề xuất | `GET /api/conversations(/:id)`, `POST …/messages`, `POST …/requests`, `POST …/proposals/:proposalId/answer`, `GET /api/services`, `/api/extras` |
| `/admin/hoi-thoai` | admin | G4 | Danh sách hội thoại, lọc theo trạng thái (`?trang-thai=`) | `GET /api/conversations?status=` |
| `/admin/hoi-thoai/:id` | admin | G4, G5, G6 | Trả lời khách; kiểm tra trùng + đề xuất lịch; tạo booking sau khi khách đồng ý | `GET /api/conversations/:id`, `POST …/messages`, `GET /api/resources`, `GET /api/schedule?date=`, `POST /api/schedule/check`, `POST …/proposals`, `POST /api/bookings` |
| _(G7–G11: Dự điền)_ | | | | |
| `*` | mọi người | | Trang 404 | |

Mở app có sẵn token thì gọi `GET /api/auth/me` một lần trước khi hiện route (đang tải; lỗi → Thử lại).

## 5. Product owner decisions

- Đăng xuất về `/`. Đăng nhập vai trò khác sau đó không bị đưa về trang của người trước.
- Form đề xuất lịch (G5) điền sẵn ngày và giờ từ yêu cầu đặt lịch mới nhất của khách; admin vẫn phải bấm "Kiểm tra trùng" hoặc gửi để server kiểm tra.
- Điều kiện "ngày từ hôm nay trở đi" chỉ kiểm tra ở server, vì "hôm nay" của mock cố định là 21/10/2026.
- Admin không tự nhận tin khi khách trả lời đề xuất: có nút "Xem khách đã trả lời chưa" để tải lại (PA#3 không có realtime).
- Đề xuất không giữ lịch; mọi câu chữ nói lịch chỉ được giữ khi đặt cọc 30% thành công.

## 6. Libraries

- `react-router`: định tuyến bằng `HashRouter`, để mở thẳng được mọi đường dẫn trên static server.
- Tailwind CSS v4 (`@tailwindcss/vite`): framework CSS duy nhất, đóng gói vào bản build.
- Không dùng thư viện form. Form viết bằng React state.

## 7. Not done

_(điền trước khi nộp)_
