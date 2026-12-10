# brief.md — các prompt nhóm đã gửi cho assistant cho PA#4 (nguyên văn, theo thứ tự)

Bản PA#3 của file này vẫn còn trong lịch sử git. Rubric: *PA#4 — Back end in Express*. Phân công: `docs/PHAN-CONG.md`. Mỗi prompt có một mục tương ứng dưới `## PA#4` trong `AI-LOG.md`. Prompt được soạn cùng assistant, người làm duyệt rồi mới giao.

## Prompt 1 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 10/12/2026

Contract 06-payments: thay thanh toán thử bằng VNPay sandbox.

```
Bối cảnh: PA#4 GradStudio (rubric "PA#4 — Back end in Express", rule R4, R8; mục "Payments go
through a real gateway"). Phân công trong docs/PHAN-CONG.md: Dự làm contract 05–11. Luật dự án ở
CLAUDE.md, mục "Contract và mock". Cổng đã chốt: VNPay sandbox (sandbox.vnpayment.vn), xác nhận
bằng chữ ký HMAC-SHA512 trên URL trả về, KHÔNG dùng IPN (máy chấm không nhận được callback).

Việc cần làm: CHỈ sửa contract docs/api/06-payments.md (và đúng các dòng của file này trong
bảng endpoint docs/api/README.md) để thay thanh toán thử bằng VNPay. Không viết code server, không
sửa mock/, client/, test.

Yêu cầu:
1. POST /api/bookings/:id/payments: body chỉ còn `type` ("deposit" | "remaining"). Bỏ `returnUrl`
   khỏi body (field lạ: ghi rõ là bỏ qua hay 400). Số tiền do server lấy từ booking (R3), không
   nhận từ client. Trả 201 với `payment` và `redirectUrl` là URL trang sandbox VNPay đã ký
   (ví dụ ghi giá trị dạng mẫu, vì có TMN code và chữ ký). Return URL lấy từ biến VNP_RETURN_URL.
2. Bỏ POST /api/payments/:id/simulate. Thêm một endpoint để trang kết quả gửi toàn bộ tham số
   vnp_* nhận được trên URL trả về; server kiểm tra chữ ký, vnp_TxnRef (payment có tồn tại, của
   khách đang gọi), vnp_Amount (= số tiền của payment × 100), vnp_ResponseCode /
   vnp_TransactionStatus. Đề xuất path và tên trước khi viết, dừng chờ duyệt.
3. Ghi rõ từng trường hợp: chữ ký sai / thiếu / tham số bị sửa → lỗi (mã và code lỗi theo
   README), không đổi gì. Gửi lại cùng một kết quả lần hai → 200 trả payment cũ hoặc 409, không
   bao giờ 500, không đổi trạng thái, việc của nhân viên, nhắc lịch. Thất bại hoặc khách hủy → payment
   "Thất bại", booking không đổi. Thành công + cọc → kiểm tra lại lịch như 04-schedule (R4):
   còn trống thì "Đã đặt lịch", giao việc, tạo nhắc lịch; bị chiếm thì giữ "Chờ cọc 30%" và
   failureReason nói ai bận lúc nào. Thành công + 70% → "Đã thanh toán đủ" (R6).
4. GET /api/payments/:id giữ lại cho trang kết quả, cập nhật mô tả nếu cần.
5. Ví dụ: mỗi file contract chạy trên seed mới (người chấm seed lại trước từng file). Ví dụ nào
   cần trạng thái seed không có thì tự tạo bằng request API trước. Kết quả có chữ ký VNPay không
   tạo được trong ví dụ → thể hiện bằng các lần bị từ chối (chữ ký sai, sửa số tiền, gửi lặp)
   và ghi rõ điều đó. Token viết {{token:linh}}, có ví dụ {{token:customer2}} cho S4.
6. Thêm dòng vào ## Changes của 06-payments.md và README.md: 10/12/2026, đổi gì, vì sao.

Checklist soát lại sau khi viết (lặp tới khi đạt hết):
- Mọi endpoint có: vai trò, path, body (kiểu, bắt buộc, giới hạn), 2xx, 400 theo field, 401,
  403, 404, 409; thứ tự kiểm tra ghi rõ.
- R3, R4, R6, R8 và S4 đều có câu trong contract nói server làm gì.
- Không còn chữ "simulate", "thanh toán thử", "returnUrl" trong body.
- Bảng endpoint README khớp tiêu đề trong 06-payments.md.
- Không có TMN code / hash secret thật trong file.
- git diff chỉ có docs/api/06-payments.md và README.md.

Thấy contract file khác (05, 07, 01-auth) mâu thuẫn hoặc cần đổi theo thì DỪNG và báo, không tự
sửa. Không thêm endpoint ngoài cái đã duyệt ở bước 2.
```
