# Trang chủ có ảnh thật và header gọn trên điện thoại — thiết kế

Người yêu cầu: Dự, 25/12/2026. Trạng thái: hướng làm đã chọn; chờ Dự duyệt file này và Duy đồng ý phần luật ảnh.

## Vì sao

Web của một studio ảnh mà không có tấm ảnh nào: hero là mảng nâu trống, năm ảnh mẫu là cùng một hình mũ khác màu. Khách xem giá xong không có nút để đi tiếp. Trên điện thoại, header của khách chiếm bốn hàng.

## Người dùng sẽ thấy gì

- **Hero:** ảnh thật bên phải chữ ở 1280, dưới chữ ở 360 và 768. Nút chính **Đặt lịch** (đặc màu), nút phụ **Xem gói chụp** (viền). Admin, nhân viên, superadmin không thấy **Đặt lịch**.
- **Gói chụp:** mỗi dịch vụ có một ảnh đầu thẻ, mỗi gói có nút **Đặt gói này**. Bấm vào thì mở trang chat, cuộn tới form yêu cầu với dịch vụ và gói đã chọn sẵn. Chưa đăng nhập thì qua đăng nhập rồi quay lại đúng form đó.
- **Ảnh mẫu:** một ảnh lớn và bốn ảnh nhỏ, vẫn lấy từ `GET /api/samples`. Câu "Một vài buổi chụp gần đây của studio" đổi thành "Phong cách ảnh bạn có thể chọn", vì ảnh có giấy phép không phải do studio chụp.
- **Header ở 360:** hai hàng. Hàng 1: logo, avatar, tên, Đăng xuất. Hàng 2: các link, không xuống dòng. Vẫn không có menu gập.
- **Footer:** câu "không dùng ảnh người thật" đổi thành câu nói ảnh có giấy phép và nguồn ở `PROTOTYPE.md`.

Màu, font và token giữ nguyên.

## Ảnh

- 9 tấm: 1 hero, 3 ảnh dịch vụ, 5 ảnh mẫu (`smp-1` đến `smp-5`). Đề bài cho dùng ảnh có giấy phép nếu ghi nguồn trong `PROTOTYPE.md`.
- Không nhận ra mặt ai: chụp sau lưng, tung mũ, bó hoa, bàn tay cầm bằng. Không có logo trường hay thương hiệu.
- Lưu trong repo, không tải từ ngoài khi chạy. Hero tối đa 250 KB, mỗi ảnh khác tối đa 150 KB, đã xóa EXIF.
- `title` và `alt` của ảnh mẫu phải tả đúng tấm ảnh được chọn.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| Để mọi ảnh trong client | Nhanh, không đụng server | Ảnh mẫu thành dữ liệu viết cứng trong client, trái luật dự án |
| **Ảnh mẫu qua API, ảnh trang trí trong client (chọn)** | Đúng luật, ảnh mẫu vẫn là dữ liệu | Phải sửa contract, seed và thêm test |
| Thêm bảng ảnh và màn quản lý ảnh cho admin | Studio tự đổi ảnh | Thêm nhiều endpoint và một màn, quá phạm vi |

Đường dẫn ảnh mẫu mới là `/api/files/samples/<id>.jpg`. Đường dẫn `.svg` cũ vẫn chạy, nên test hiện có không phải sửa.

## Không làm lần này

Màn chọn ảnh, thanh tiến trình booking, bảng admin, giờ mở cửa, đăng ký tài khoản, ảnh preview trong seed.

## Ràng buộc

- Duy phải đồng ý đổi luật "Không dùng ảnh người thật" trong `docs/RULES.md` trước khi đưa ảnh vào repo.
- Chỉ merge vào `main` sau khi tag `final` của PA#5 đã được gắn.
- Không thêm dependency. Không sửa `mock/`.
- Dự chọn ảnh và cho phép tải từ danh sách có nguồn, giấy phép và dung lượng.
