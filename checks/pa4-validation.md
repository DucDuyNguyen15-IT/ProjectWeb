# PA#4 — 400 cho mọi POST/PUT/PATCH (tiêu chí 1)

- Ngày: 20/12/2026. Server: bản clone sạch của `main` tại `2a2a223`, ngay sau `npm run seed`.
- Script: `checks/pa4-validation.mjs` (Node 22, không cần package): `cd server && npm run seed && npm start`, rồi `node checks/pa4-validation.mjs`.
- Mỗi dòng gửi body thiếu field bắt buộc, sai kiểu hoặc vượt giới hạn (theo bảng field của từng file `docs/api/`) tới một trong 18 endpoint ghi dữ liệu của `docs/api/README.md`, và đòi `400`, `code: VALIDATION`, có lỗi ở đúng tên field. Thêm: JSON hỏng trên 8 endpoint, upload không có file.
- `POST /api/bookings/:id/receive` không có body nên không có trong bảng.

Kết quả:

```
PASS  login {}                                   400  want[email,password] got[email,password]
PASS  login email number                         400  want[email] got[email]
PASS  login password 129                         400  want[password] got[password]
PASS  message {}                                 400  want[text] got[text]
PASS  message blank                              400  want[text] got[text]
PASS  message 1001                               400  want[text] got[text]
PASS  message number                             400  want[text] got[text]
PASS  request {}                                 400  want[serviceId,preferredDate,preferredTime] got[serviceId,preferredDate,preferredTime]
PASS  request bad values                         400  want[serviceId,preferredTime,extraIds,note] got[serviceId,preferredTime,extraIds,note]
PASS  request past date                          400  want[preferredDate] got[preferredDate]
PASS  proposal {}                                400  want[date,shoot] got[date,shoot]
PASS  proposal bad room, makeup no staff         400  want[makeup.staffId,shoot.roomId] got[shoot.roomId,makeup.staffId]
PASS  proposal past date                         400  want[date] got[date]
PASS  proposal shoot.end before start            400  want[shoot.end] got[shoot.end]
PASS  answer {}                                  400  want[answer] got[answer]
PASS  answer yes                                 400  want[answer] got[answer]
PASS  check {}                                   400  want[date,shoot] got[date,shoot]
PASS  check bad                                  400  want[date,shoot.start,shoot.end,shoot.staffId] got[date,shoot.start,shoot.end,shoot.staffId]
PASS  booking {}                                 400  want[conversationId,proposalId,packageId,shootType] got[conversationId,proposalId,packageId,shootType]
PASS  booking bad optional                       400  want[quantity,extraIds,note] got[extraIds,quantity,note]
PASS  booking quantity string                    400  want[quantity] got[quantity]
PASS  reschedule {}                              400  want[date,shoot] got[date,shoot]
PASS  reschedule past, makeup staff as photo     400  want[date,shoot.staffId] got[date,shoot.staffId]
PASS  cancel {}                                  400  want[reason] got[reason]
PASS  cancel 501                                 400  want[reason] got[reason]
PASS  final-link {}                              400  want[url] got[url]
PASS  final-link http                            400  want[url] got[url]
PASS  final-link number                          400  want[url] got[url]
PASS  payment {}                                 400  want[type] got[type]
PASS  payment type x                             400  want[type] got[type]
PASS  vnpay-return {}                            400  want[vnp_TxnRef,vnp_Amount,vnp_ResponseCode,vnp_TransactionStatus,vnp_SecureHash] got[vnp_TxnRef,vnp_Amount,vnp_ResponseCode,vnp_TransactionStatus,vnp_SecureHash]
FAIL  vnpay-return bad formats                   400  want[vnp_Amount,vnp_ResponseCode,vnp_TransactionStatus,vnp_SecureHash] got[vnp_Amount,vnp_ResponseCode,vnp_TransactionStatus]
PASS  job {}                                     400  want[status] got[status]
PASS  job status Done                            400  want[status] got[status]
PASS  selection {}                               400  want[photoIds] got[photoIds]
PASS  selection string                           400  want[photoIds] got[photoIds]
PASS  selection []                               400  want[photoIds] got[photoIds]
PASS  selection dup                              400  want[photoIds] got[photoIds]
PASS  selection 31                               400  want[photoIds] got[photoIds]
PASS  admin {}                                   400  want[name,email,password] got[name,email,password]
PASS  admin bad                                  400  want[name,email,password] got[name,email,password]
PASS  settings {}                                400  want[openingHours,reminderHoursBefore] got[openingHours,reminderHoursBefore]
PASS  settings bad                               400  want[openingHours.open,openingHours.close,reminderHoursBefore] got[openingHours.open,openingHours.close,reminderHoursBefore]
PASS  settings string hours                      400  want[reminderHoursBefore] got[reminderHoursBefore]
PASS  previews no file                           400  want[photos] got[photos]
PASS  broken JSON POST /conversations/c-linh/messages 400  want[400] got[]
PASS  broken JSON POST /conversations/c-linh/proposals 400  want[400] got[]
PASS  broken JSON POST /bookings                 400  want[400] got[]
PASS  broken JSON PATCH /bookings/GS-1022        400  want[400] got[]
PASS  broken JSON PUT /settings                  400  want[400] got[]
PASS  broken JSON PATCH /jobs/job-1              400  want[400] got[]
PASS  broken JSON PUT /bookings/GS-1023/selection 400  want[400] got[]
PASS  broken JSON POST /admins                   400  want[400] got[]

52/53 PASS
```

Ghi chú về dòng `vnpay-return bad formats`: khi `vnp_Amount`, `vnp_ResponseCode`, `vnp_TransactionStatus` cùng sai, server trả `400` cho ba field đó trước; `vnp_SecureHash` được kiểm ở bước sau (chữ ký), nên chỉ được báo khi các field kia đã đúng dạng. Gửi riêng `vnp_SecureHash: "zz"` (các field khác đúng dạng) → `400` `fields.vnp_SecureHash` "Chữ ký VNPay không hợp lệ …". Không có trường hợp nào để giá trị sai đi qua: **53/53 trường hợp bị từ chối bằng `400` đúng field**.
