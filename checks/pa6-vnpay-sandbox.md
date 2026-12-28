# PA#6: trả cọc thật trên VNPay sandbox, 28/12/2026

Chrome, tài khoản demo Gia Bảo, booking GS-1022, thẻ test NCB do VNPay công bố. Assistant (Claude Code) thao tác, Dự cho phép.

| Ca | Kết quả |
|---|---|
| Chọn ngân hàng rồi bỏ đi, bấm Đặt cọc lại | Mở lại được cùng mã, database vẫn một giao dịch |
| Mở cùng giao dịch ở tab hai | Tab một báo "Có lỗi xảy ra trong quá trình xử lý", không trả được nữa; tab hai trả tiếp được |
| Tab hai đã nhập thẻ và đang ở bước OTP, bấm Đặt cọc ở tab một | VNPay từ chối (`Error.html?code=01`), và tab OTP báo "Đơn hàng không tồn tại hoặc đã được xử lý": không tab nào trả được |
| Bấm lại sau khi hết 15 phút | Có mã mới `pay-6`, VNPay nhận |
| Bấm khi `pay-6` đang mở (sau 7338e1a) | Web hỏi trước; chọn "Mở lại trang VNPay" thì sang được VNPay |
| Trả hết bằng `pay-6` | `vnp_ResponseCode=00`, giao dịch Thành công, booking Đã đặt lịch, đã thu 3.675.000đ, có việc cho Hà |

Ca thứ ba là lý do của 7338e1a: web hỏi khách trước khi mở lại, không tự mở nữa.

Chưa thử: khoản 70%, thẻ quốc tế, QR; khách trả xong nhưng đóng tab trước khi quay về web.
