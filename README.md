# TOEIC Reading v07 · Hệ thống thi đọc hiểu

**Võ Thị Ngọc Hiền · 2386400019 · 23DKHA1**  
Bài giữa kỳ Lập trình di động

Giảng viên nhập đề Word, duyệt câu hỏi và xuất bản trên Web. Sinh viên làm bài trên Android trong 75 phút. FastAPI lưu bài vào SQL Server, chấm điểm và tổng hợp kết quả cho giảng viên.

[Đề Word dùng để import](2386400019_Reading_v07.docx) · [Báo cáo Word](demo/Bao-cao-V2-2386400019.docx) · [Sơ đồ cơ sở dữ liệu](demo/ERD-Reading-v07.png) · [Figma giảng viên](https://www.figma.com/design/MfLNgzYZHEq8lctar2C7ap/TOEIC-Reading-v07-Teacher-Web?node-id=0-1) · [Stitch sinh viên](https://stitch.google.com/projects/14117957600449316232)

![Bảng điều khiển giảng viên](demo/Giang-vien-V2/02-tong-quan.png)

<p align="center">
  <img src="demo/Reading-V2/02-home.png" width="23%" alt="Trang chủ sinh viên">
  <img src="demo/Reading-V2/04-part5.png" width="23%" alt="Làm bài Part 5">
  <img src="demo/Reading-V2/05-confirm.png" width="23%" alt="Xác nhận nộp bài">
  <img src="demo/Reading-V2/06-result.png" width="23%" alt="Kết quả thi">
</p>

## 1. Cấu trúc và môi trường

| Thư mục | Nội dung |
| --- | --- |
| Backend/database | Script SQL Server, chương trình tạo và kiểm tra bảng, ERD |
| Backend/full-stack-fastapi-template-0.12.0/backend | FastAPI, bộ đọc DOCX, xử lý bài thi và thống kê |
| Backend/full-stack-fastapi-template-0.12.0/frontend | Web giảng viên dùng React, TypeScript và Vite |
| Frontend/toeic_student | Ứng dụng Flutter cho sinh viên Android |
| design-v2 và demo | Thiết kế, bản xem trước, báo cáo và ảnh chạy thử |

Chuẩn bị Git, Docker Desktop hoặc SQL Server 2022, Python 3.12, Node.js 22.17 và npm, Flutter 3.38.10 với Dart 3.10.9, Android SDK và JDK 17. Khởi động Genymotion hoặc máy ảo Android Studio. Dùng **flutter doctor -v** để kiểm tra Android toolchain.

Kho bài làm được đặt ở chế độ riêng tư. Để tải bằng Git, đăng nhập tài khoản được cấp quyền trước khi clone.

~~~bash
git clone https://github.com/ngocnhimm/TOEIC-Reading-v07-2386400019.git TOEIC
cd TOEIC
~~~

Các lệnh dưới đây dùng Bash hoặc Zsh. Mỗi terminal mới bắt đầu tại thư mục gốc vừa clone, nơi có file Word. Trên Windows có thể dùng Git Bash với Python cho Windows và thay lệnh kích hoạt môi trường bằng **source .venv/Scripts/activate**.

## 2. Khởi tạo SQL Server

Nếu đã có SQL Server nhận kết nối tại **127.0.0.1,14331** bằng tài khoản **sa**, chuyển sang bước 3. Nếu dùng Docker trên máy x86-64, mở Docker Desktop và chạy một lần trong Bash. Chọn mật khẩu mạnh riêng cho máy chấm và giữ lại để nhập khi chạy script.

~~~bash
bash
read -rsp "Mật khẩu sa: " MSSQL_SA_PASSWORD
echo
export MSSQL_SA_PASSWORD
docker run --name toeic-sql -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD \
  -p 127.0.0.1:14331:1433 -v toeic-data:/var/opt/mssql \
  -d mcr.microsoft.com/mssql/server:2022-latest
unset MSSQL_SA_PASSWORD
docker logs --tail 25 toeic-sql
~~~

Chờ log báo **SQL Server is now ready for client connections**. Lần sau chỉ cần chạy **docker start toeic-sql**. Volume toeic-data giữ dữ liệu khi dừng container. Nếu dùng SQL Server trên máy khác, bỏ qua hai lệnh run_sql.py ở bước 3. Khi đó, có thể chạy script 01 và 02 trong Backend/database bằng SSMS rồi chỉnh SQL_HOST và SQL_PORT trong file .env ở bước 3 cho đúng máy chủ.

## 3. Terminal A · API và tài khoản

~~~bash
cd Backend/full-stack-fastapi-template-0.12.0/backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --prefer-binary -r requirements-phase03.txt
python ../../database/run_sql.py create
python ../../database/run_sql.py check
python setup_local.py
~~~

- Hai lệnh SQL hỏi mật khẩu sa. Chỉ chạy **create** khi chưa có database. Kết quả mong đợi là **TOEIC_2386400019** với 9 bảng.
- **setup_local.py** tạo file .env trong thư mục API và sinh SECRET_KEY. Khi chạy lần đầu, nhập mật khẩu sa rồi đặt mật khẩu riêng từ 8 đến 128 ký tự cho từng tài khoản bên dưới. Nếu đã có .env, chương trình dùng cấu hình sẵn có. Tài khoản đã tồn tại sẽ giữ nguyên mật khẩu.
- Nếu kết nối ngoài cấu hình mặc định thất bại, chỉnh file .env vừa tạo rồi chạy lại setup_local.py. Giữ riêng file này trên máy chấm.

| Tài khoản | Nơi đăng nhập |
| --- | --- |
| teacher@example.com | Web giảng viên |
| student@example.com | Ứng dụng Android |

Khởi động API trong cùng terminal và giữ cửa sổ mở.

~~~bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 5025
~~~

Mở [Swagger UI](http://127.0.0.1:5025/docs). Để máy ảo truy cập qua mạng riêng nếu địa chỉ loopback không hoạt động, xem bước 5.

## 4. Terminal B · Web giảng viên

~~~bash
cd Backend/full-stack-fastapi-template-0.12.0/frontend
cp .env.example .env.local
npm ci --cache .npm-cache
npm run dev -- --port 5173 --strictPort
~~~

Mở **[http://localhost:5173](http://localhost:5173)**. Dùng đúng tên localhost vì API giới hạn CORS theo FRONTEND_HOST. File .env.local đặt VITE_API_URL=http://127.0.0.1:5025. Khởi động lại Vite sau khi thay đổi cấu hình.

1. Đăng nhập bằng tài khoản giảng viên. Chọn **Import đề thi** và tải file **2386400019_Reading_v07.docx** ở gốc kho.
2. Kiểm tra 100 câu từ 101 đến 200, 400 lựa chọn và 15 hình ảnh. Part 5, 6 và 7 lần lượt có 30, 16 và 54 câu.
3. Nhập đề, mở bản nháp, thử chỉnh sửa rồi lưu. Kiểm tra ứng dụng sinh viên chưa hiển thị đề nháp.
4. Chọn **Xuất bản** và xác nhận. Đề đã xuất bản được khóa chỉnh sửa. Nếu muốn chạy kiểm thử SQL ở mục 6, thực hiện trước khi xuất bản.

## 5. Terminal C · Ứng dụng sinh viên

~~~bash
cd Frontend/toeic_student
flutter pub get
flutter devices
~~~

Chọn **một** lệnh theo máy ảo. Nếu có nhiều thiết bị, thêm **-d ID_THIET_BI** sau flutter run. Dùng chế độ debug để thử API HTTP cục bộ.

~~~bash
# Genymotion với địa chỉ máy chủ 10.0.3.2
flutter run
~~~

~~~bash
# Android Studio Emulator
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5025/api/v1
~~~

Nếu máy ảo không truy cập được máy chủ qua địa chỉ trên, dùng ADB reverse với một thiết bị đang kết nối. Cách này giữ API trên loopback và cần thực hiện lại khi khởi động lại máy ảo.

~~~bash
adb devices
adb reverse tcp:5025 tcp:5025
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:5025/api/v1
~~~

Đăng nhập bằng tài khoản sinh viên, chọn đề vừa xuất bản và bắt đầu thi. Thử chọn, đổi, bỏ đáp án và kiểm tra số câu chưa làm trước khi nộp. Khi còn dưới 5 phút, đồng hồ cảnh báo. Hết giờ, hệ thống thu bài và khóa đáp án. Sau khi nộp, tổng câu đúng, sai và bỏ qua phải bằng 100. Quay lại Web, chọn **Thống kê kết quả** để xem lượt thi, điểm trung bình và 10 câu có nhiều lượt trả lời sai nhất.

## 6. Kiểm thử và chạy lại

Chạy từng nhóm lệnh trong thư mục tương ứng ở bước 3, 4 hoặc 5. Dùng terminal riêng khi dịch vụ vẫn đang chạy.

~~~bash
# API, đã kích hoạt .venv. Kiểm tra định dạng Word, không cần SQL.
python test_parser.py ../../../2386400019_Reading_v07.docx

# Database thử nghiệm có sinh viên và một đề nháp 100 câu chưa có lượt thi.
# Kiểm tra lưu, nộp, hết giờ và khóa đáp án trong giao dịch được hoàn tác.
python test_attempts_sql.py
~~~

~~~bash
# Web
npm run build
~~~

~~~bash
# Flutter
flutter test
~~~

Những lần chạy tiếp theo, khởi động SQL Server, kích hoạt .venv và chạy lại Uvicorn, Vite và Flutter. Không cần tạo lại bảng hay tài khoản.

| Hiện tượng | Cách kiểm tra |
| --- | --- |
| SQL báo lỗi đăng nhập hoặc không kết nối được | Kiểm tra docker ps, log khởi động, cổng 14331 và mật khẩu sa trong .env. |
| Web báo Error hoặc không đăng nhập được | Mở Swagger trước, kiểm tra .env.local của Web, dùng localhost:5173 và đăng nhập lại khi phiên cũ hết hạn. |
| Mobile không thấy đề | Kiểm tra địa chỉ API có đuôi /api/v1, quyền sinh viên và trạng thái đã xuất bản. |
| Máy ảo báo lỗi mạng | Thử ADB reverse ở bước 5 rồi chạy lại Flutter với đúng API_BASE_URL. |
| Cần dừng ứng dụng | Nhấn q trong Flutter, Ctrl+C ở Vite và Uvicorn rồi chạy docker stop toeic-sql nếu dùng container trên. |

Dự án dùng mã khung FastAPI 0.12.0 đã điều chỉnh cho SQL Server. [Giấy phép mã khung](Backend/full-stack-fastapi-template-0.12.0/LICENSE) · [Tài liệu API thi](Backend/full-stack-fastapi-template-0.12.0/backend/ATTEMPTS.md) · [Ảnh Web](demo/Giang-vien-V2) · [Ảnh Mobile](demo/Reading-V2)
