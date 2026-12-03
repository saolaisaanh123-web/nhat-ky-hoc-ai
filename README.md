# Nhật ký học AI & Thuật toán

Sổ tay học cá nhân bằng tiếng Việt, chạy bằng HTML, CSS và JavaScript thuần. Bảy chặng có thể học theo thứ tự bất kỳ.

## Chạy trên máy

Trong thư mục chứa `index.html`, chạy `python3 -m http.server 8000` rồi mở `http://localhost:8000/`. Trên Windows có thể dùng `py -m http.server 8000`. Dùng cùng trình duyệt, địa chỉ và cổng mỗi lần để tiếp tục nhật ký.

## GitHub Pages

Đưa các tệp ở thư mục gốc lên nhánh `main`. Trong **Settings → Pages → Build and deployment**, chọn **Deploy from a branch**, chọn **main** và **/(root)** rồi lưu. Khi GitHub triển khai xong, mở địa chỉ Pages hiển thị tại đó. Các tài nguyên dùng đường dẫn tương đối.

## Sử dụng

Điểm danh ở **Hôm nay**, chọn **Sửa nhật ký hôm nay** để ghi thêm nhiều kỹ năng, số phút và ghi chú. Chọn **Bổ sung ngày học** rồi đổi ngày để ghi bù. Bạn cũng có thể bấm một ngày trong lịch tuần để xem hoặc ghi bù. Trong **Lộ trình**, tìm tên kỹ năng có dấu hoặc không dấu, hoặc mở một chặng để xem bài tự kiểm, đánh dấu đang học hoặc ghi kết quả. Dùng **Sửa** trong lịch sử tự kiểm để sửa một lần ghi nhầm. Mức 3 yêu cầu đã đạt mức 2 ít nhất bảy ngày trước và có mô tả bài biến thể.

Trong **Tiến bộ**, chọn tháng để xem lịch và so sánh mức gần nhất trước tháng đó với lần tự kiểm cuối cùng trong tháng. Hai số thống kê kỹ năng luôn phản ánh mức hiện tại.

## Chỉnh lộ trình

Sửa `course.js`. Mỗi chặng có tên (`title`), bài cuối chặng (`exam`) và danh sách `skills`. Có thể sửa `name`, `learn`, `test` của kỹ năng. Giữ nguyên `id` đã có để nhật ký cũ nhận đúng kỹ năng. Khi thêm kỹ năng hãy đặt ID mới, duy nhất.

## Sao lưu và chuyển thiết bị

Nhật ký nằm trong localStorage của trình duyệt. Trước khi xóa dữ liệu web, chuyển trình duyệt hoặc đổi thiết bị, chọn **Xuất bản sao JSON** và giữ tệp ở nơi riêng tư ngoài repository. Trên thiết bị đích, mở web, chọn **Nhập bản sao JSON**, chọn tệp rồi xác nhận thay toàn bộ nhật ký. Hai thiết bị không tự đồng bộ.
