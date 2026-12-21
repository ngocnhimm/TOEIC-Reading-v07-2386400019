# API thi TOEIC cho Flutter

Dùng tiền tố `/api/v1` và header `Authorization: Bearer <token>` của sinh viên cho mọi yêu cầu, kể cả ảnh.

| Phương thức | Đường dẫn | Kết quả |
|---|---|---|
| POST | /exams/{exam_id}/attempts | Mở đề đã xuất bản hoặc tiếp tục lượt đang làm. Tạo lượt mới nếu lượt trước đã kết thúc. |
| GET | /attempts/{id} | Khôi phục bài và lựa chọn đã lưu hoặc nhận kết quả khi hết giờ |
| GET | /attempts/{id}/images/{content_id} | Dữ liệu ảnh |
| PATCH | /attempts/{id}/answers | Lưu các lựa chọn thay đổi |
| POST | /attempts/{id}/submit | Chấm các đáp án đã lưu, có thể kèm thay đổi cuối. Gọi lại trả cùng kết quả. |
| GET | /attempts/{id}/result | Kết quả hoặc HTTP 409 nếu chưa kết thúc |

Lưu id lượt thi để mở lại bằng GET sau khi mất kết nối. Dùng remaining_seconds cho đồng hồ, đồng bộ lại khi app quay về foreground. Các mốc thời gian trong phản hồi là UTC. Máy chủ kiểm tra hạn khi nhận bài và quét lượt quá hạn mỗi 10 giây khi FastAPI chạy.

Hiển thị questions theo thứ tự trả về. Ghép contents theo passage_id và position, kể cả bài chỉ có ảnh. Hiển thị options theo thứ tự mảng. Nếu gán chữ A–D theo vị trí hiển thị, lưu và gửi label gốc của phần tử tương ứng. Dùng question_no gốc để lưu, kể cả khi Part 5 đã đảo thứ tự.

Ví dụ body PATCH hoặc POST submit cho câu 101 chọn B và câu 102 bỏ chọn

```json
{"answers":{"101":"B","102":null}}
```

Gửi tuần tự khi thay đổi lựa chọn. Khi PATCH trả 409, khóa lựa chọn rồi lấy kết quả. HTTP 422 báo dữ liệu sai. Kết quả có status SUBMITTED hoặc AUTO_SUBMITTED, correct_count, wrong_count, skipped_count và total_questions.

## Kiểm thử

Chạy `.venv/bin/python test_attempts_sql.py` từ thư mục backend của FastAPI với httpx, một tài khoản sinh viên và một đề Reading v07 nháp chưa có lượt làm. Dùng SQL Server cục bộ cho phát triển. Test thay thế bước xác thực, gọi API qua TestClient và rollback mọi thay đổi. SQL Server có thể tăng bộ đếm IDENTITY dù rollback.
