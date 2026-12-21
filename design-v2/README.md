# TOEIC Reading V2

Đây là bản xem trước cục bộ. Hai liên kết sau là dự án đích. Bản V2 là mặc định trên React và Flutter. Ảnh thiết kế trực tuyến có thể khác bộ ảnh này.

- [Figma – Website giảng viên](https://www.figma.com/design/MfLNgzYZHEq8lctar2C7ap/TOEIC-Reading-v07-%E2%80%93-Teacher-Web?node-id=0-1)
- [Google Stitch – Ứng dụng sinh viên](https://stitch.google.com/projects/14117957600449316232?utm_source=chatgpt.com)

Mở **index.html** xem 17 màn hình và 3 trạng thái ngoại tuyến. Số liệu minh họa trong thiết kế không phải điểm thi thật.

## Website

Mở [giao diện mới](http://localhost:5173/login?design=v2) khi Vite đang chạy. Dùng [giao diện cũ](http://localhost:5173/login?design=classic) để xem bản cũ. Giao diện được ghi nhớ trong tab. Khi cần build riêng có thể đặt VITE_READING_DESIGN=classic.

Bảy tệp SVG đánh số trong web là các khung thiết kế 1440 × 960, chưa phải ảnh đo trực tiếp từ trình duyệt. Hình minh họa reading-v2.svg dùng chung với mã React. Có thể đặt từng tệp SVG vào vùng trống trong file Figma hiện có.

Nếu muốn giữ các lớp chữ có thể sửa, dùng figma-code.js làm mã chính cho một plugin phát triển cục bộ do Figma tạo, chạy trong đúng file Teacher Web, trên trang muốn thêm khung. Mã không gọi dịch vụ bên ngoài. Mã đặt khung ở bên phải phần đang có và nhận diện nhóm đã tạo để tránh thêm trùng. Đã kiểm tra cú pháp và mô phỏng tại máy, chưa chạy thử trên Figma. Tham khảo [plugin manifest](https://developers.figma.com/docs/plugins/manifest/) và [API tạo lớp Figma](https://developers.figma.com/docs/plugins/api/figma/).

## Ứng dụng


Để chạy từ Frontend/toeic_student, dùng `flutter run`. Dùng `flutter run --dart-define=READING_V2=false` để chạy bản cũ. Mười ảnh PNG trong mobile là ảnh kết xuất widget, có dữ liệu minh họa. Xem STITCH.md để biết cách sắp xếp màn hình ở dự án đích.

## Kiểm thử nghiệp vụ

Ảnh giao diện ban đầu và kiểm thử website được lưu riêng tại demo/Giang-vien-V2. Từ thư mục FastAPI, chạy `.venv/bin/python check_teacher_web.py` để kiểm tra website trên Chrome với cơ sở dữ liệu phát triển. Dữ liệu thử được hoàn tác, số định danh tự tăng có thể nhảy. Bài thử trình duyệt dùng bản giao diện mặc định V2. Bản V2 được kiểm tra bằng TypeScript, Vite, Dart và Flutter.
