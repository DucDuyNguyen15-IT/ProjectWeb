# AWS của GradStudio (Singapore, `ap-southeast-1`)

```
Nhân viên tải ảnh → Express → S3 (riêng tư) → Express kiểm tra quyền → khách xem
Cọc thành công → COMMIT → SQS FIFO → Lambda → SES → e-mail của khách
                              └ lỗi 3 lần → gradstudio-mail-failed.fifo
Đăng ký → Cognito gửi mã 6 số → Express hỏi Cognito mã có đúng không → tạo tài khoản trong PostgreSQL
```

Không có AWS thì app vẫn chạy: bỏ trống `S3_BUCKET`, `MAIL_QUEUE_URL` và `COGNITO_CLIENT_ID` trong `server/.env`, ảnh về `UPLOAD_DIR`, mail đi qua SMTP, đăng ký không cần mã.

## Tạo

```bash
cd infra
echo 'mail_from = "<địa chỉ đã xác minh trong SES>"' > terraform.tfvars
terraform init
terraform plan -out=x.tfplan      # đọc trước khi tạo
terraform apply x.tfplan
terraform output                  # điền S3_BUCKET, MAIL_QUEUE_URL, COGNITO_CLIENT_ID vào server/.env
aws iam create-access-key --user-name gradstudio-server   # điền AWS_* vào server/.env, chỉ hiện một lần
```

`terraform.tfstate` nằm ở máy đã chạy, không vào git. Chỉ chạy Terraform từ một máy; mất file này thì phải xóa tài nguyên bằng tay.

## Cần biết

- Khóa của server chỉ đọc, ghi, xóa ảnh trong bucket này và gửi tin vào hàng đợi này.
- SES đang ở chế độ thử: chỉ gửi được tới địa chỉ đã xác minh. Địa chỉ `@gradstudio.test` không nhận được, tin sẽ vào hàng đợi lỗi.
- Cognito gửi mã từ địa chỉ riêng của AWS nên không bị chế độ thử của SES chặn, nhưng mỗi ngày chỉ gửi được một số ít mail.
- Hàng đợi FIFO bỏ tin trùng mã thanh toán trong 5 phút. Lambda gửi xong mà chưa kịp báo SQS thì khách có thể nhận hai mail; trường hợp này hiếm và không ảnh hưởng tới tiền.
- Server dừng đúng lúc vừa commit mà chưa gửi tin vào SQS thì mail đó mất. Booking vẫn đúng.
- Khách trả cọc nhưng giờ vừa bị giữ mất, rồi quản lý đổi giờ để dùng khoản cọc đó: chưa có mail cho trường hợp này.

## Xóa

`terraform destroy`. Trước đó phải xóa ảnh trong bucket và khóa của user `gradstudio-server`.
