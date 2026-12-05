# ChdTex với bộ TeX trên máy
ChdTex chỉ tạo một ZIP chứa dự án và hướng dẫn cho tệp chính đã chọn. Đây không phải dịch vụ localhost, cầu nối tự chạy hoặc trình cài bộ TeX. Không có lệnh nào được thực thi từ trình duyệt.

## Khi cần dùng XeLaTeX, LuaLaTeX hoặc bộ gói riêng
1. Tại ChdTex, chọn tệp chính. Chọn bộ TeX trên máy và tải ZIP.
2. Chỉ đánh dấu đính kèm kho gói riêng nếu bản biên dịch cần các tệp đó. ZIP xuất về máy có thể chứa nội dung nhạy cảm hoặc có bản quyền; không chuyển tiếp nếu chưa được phép. Tệp tại dự án sẽ được ưu tiên nếu trùng đường dẫn với kho gói.
3. Giải nén vào thư mục mới. Mở tệp chính bằng trình soạn TeX trên máy; chọn đúng pdfLaTeX, XeLaTeX hoặc LuaLaTeX. Hoặc đọc tệp CHDTEX-HUONG-DAN-BIEN-DICH.txt để xem lệnh Terminal dành riêng cho tệp chính.
4. Chỉ chạy mã do mình tạo hoặc đã kiểm tra và tin cậy. Shell escape tắt sẵn trong lệnh hướng dẫn, nhưng đây không phải cơ chế cách ly tệp của máy. Với TeX không rõ nguồn, không chạy trực tiếp trên máy. Các tệp thực thi/cấu hình ẩn không được đưa vào ZIP.

## Vì sao chưa có cầu nối tự động?
Cầu nối không thể dựa vào mỗi CORS hay `-no-shell-escape`. Một trình biên dịch tự động phải cách ly toàn bộ công việc, không để TeX truy cập thư mục cá nhân, mạng hoặc chạy lệnh host. Cần kiểm tra trực tiếp cơ chế cách ly trên hệ điều hành được hỗ trợ trước khi phát hành. Bản này không mở port, không có tác vụ nền, không yêu cầu quyền hệ thống, và không tự gửi dự án đi đâu.
