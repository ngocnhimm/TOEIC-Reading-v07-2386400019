# Thiết kế ứng dụng sinh viên

Dự án đích [Google Stitch 14117957600449316232](https://stitch.google.com/projects/14117957600449316232?utm_source=chatgpt.com). Mười ảnh trong thư mục mobile được xuất trực tiếp từ widget Flutter với dữ liệu mẫu. Mỗi ảnh là 780 × 1688 px, tương ứng 390 × 844 điểm ở tỉ lệ 2×. Điểm 84% chỉ là ví dụ trình bày.

## Nội dung để tạo phiên bản mới trong dự án hiện có

Chỉ chỉnh sửa dự án Mobile đang mở. Nếu đã có nhóm V2 thì cập nhật tại chỗ, tránh tạo trùng. Nếu chưa có, tạo thêm một nhóm màn hình "Reading V2 · Sinh viên" trong dự án đang mở, giữ nguyên nhóm cũ. Nếu có ảnh đính kèm, ưu tiên bố cục của 10 ảnh chính theo số thứ tự và 3 ảnh biến thể của màn 05. Giữ nguyên tiếng Việt có dấu, nội dung đề thi bằng tiếng Anh. Mỗi màn hình có kích thước logic 390 × 844, nền giấy sáng #F5F6EF, chữ chính #132F2E, chữ phụ #536C65, nút xanh #106958, khối nổi bật #103E3C, nút khám phá màu cam #FFB679. Dùng Roboto hỗ trợ tiếng Việt. Lề ngang 20, khoảng cách 12–24. Nút cao tối thiểu 46, thẻ nền trắng viền #DCE5DF và góc tròn 16. Dùng hình cuốn sách mở, mặt trời cam và lá xanh theo ảnh tham chiếu.

1. Đăng nhập bằng email sinh viên và mật khẩu. Đặt hình sách phía trên lời chào.
2. Trang chủ có lời chào, ảnh đại diện bằng chữ cái, khối Reading, nút Khám phá đề thi và thẻ đề.
3. Danh sách có ô tìm theo tên, trạng thái xuất bản, thời lượng và số câu.
4. Chi tiết đề Reading v07 có 100 câu, 75 phút, Part 5 gồm 30 câu, Part 6 gồm 16 câu và Part 7 gồm 54 câu, hướng dẫn và nút bắt đầu.
5. Làm bài với tiến độ, đếm ngược, đánh dấu, bốn đáp án A–D, chuyển câu, danh sách câu và nộp. Cho phép cuộn văn bản và phóng to hình bài đọc.
6. Bảng câu hỏi theo Part. Câu hiện tại màu tím #45499E, câu đã làm xanh lá, câu đánh dấu màu nâu cam, câu chưa làm nền trắng. Chừa khoảng trống dưới chú thích cho thanh Android.
7. Hộp xác nhận nộp hiển thị số câu đã làm, chưa làm, đã đánh dấu, thời gian còn lại và hai nút Tiếp tục làm bài, Xác nhận nộp.
8. Kết quả có vòng phần trăm, số câu đúng, sai, bỏ trống, thời gian và nút Về trang chủ.
9. Cá nhân hiển thị tên, email, vai trò, ngôn ngữ và đăng xuất.
10. Lịch sử làm bài ở trạng thái trống, giữ thanh điều hướng giống Trang chủ. Không tạo kết quả giả trong Lịch sử.

Đặt tên màn hình theo thứ tự 01 đến 10. Luồng chính đi từ 01 đến 05. Từ 05 mở 06 để chuyển câu hoặc 07 để xác nhận nộp. Tiếp tục làm bài quay về 05. Xác nhận nộp đến 08 rồi về 02. Từ trang chủ mở 09 và 10 bằng thanh điều hướng. Đăng xuất về 01. Thể hiện rõ khả năng đổi hoặc bỏ chọn đáp án trước khi nộp, khóa lựa chọn khi hết giờ và cảnh báo số câu bỏ trống. Màn hình 05–07 minh họa lúc đang làm bài, còn 08 minh họa kết quả cuối giờ.

Bổ sung 3 trạng thái của màn 05 trong cùng nhóm. Không thêm mục vào thanh điều hướng.
05B · Part 6, câu 131. Đoạn thư có chỗ trống “Please (131) ------- your desk by Friday.” và lựa chọn clear, cleared, clearing, clearly.
05C · Part 7, câu 147. Thông báo “On Friday, the library will close at 4 p.m. for repairs.” Câu hỏi “Why will the library close early?” và 4 lựa chọn. Khi còn dưới 5 phút, dùng biểu tượng đồng hồ và thời gian màu đỏ, ví dụ 04:55.
05D · Hết giờ. 00:00, “Đã hết giờ. Đáp án đã khóa.”, hiển thị đang tự nộp, vô hiệu hóa chọn đáp án và nộp lặp. Sau khi có kết quả thì sang 08. Đây là trạng thái mô phỏng. Giữ luồng nộp sớm qua 07.
Dữ liệu kết quả mẫu ở 08 gồm 84 đúng, 13 sai, 3 bỏ trống, tổng 100. Dùng nhãn tiếng Việt có dấu. 
Giữ thứ tự và vị trí nút điều hướng như ảnh. Dùng dữ liệu mẫu cho bản thiết kế. Không đổi quyền chia sẻ hoặc xóa màn hình cũ.
