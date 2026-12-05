# ChdTex

Xưởng LaTeX tiếng Việt cho giáo viên Toán. Ứng dụng tĩnh, mã đề xử lý trên thiết bị. Thiết kế và mã ứng dụng độc lập; không dùng mã nguồn hay nội dung độc quyền từ S.Tex.

## Chạy ở máy cá nhân

Cần phục vụ qua HTTP, không mở bằng `file://`:

```sh
node tools/fetch-engine.mjs
python3 -m http.server 8080
# Mở http://localhost:8080/
```

Thử đề mẫu, bấm **Biên dịch PDF**. Tệp nguồn và tài liệu đi kèm được gửi tới Web Worker của trình duyệt, không tới dịch vụ biên dịch từ xa. Các tệp bộ máy TeX và gói chuẩn tải khi cần từ cùng địa chỉ ChdTex. Tên gói còn thiếu có thể xuất hiện trong nhật ký HTTP của hosting, nhưng nội dung tệp không được gửi. Bản này chỉ xác nhận hỗ trợ pdfLaTeX; chưa hỗ trợ XeLaTeX hoặc LuaLaTeX. Không đồng bộ dự án hoặc ngân hàng qua tài khoản. Sao lưu JSON nếu dữ liệu quan trọng; xóa dữ liệu web có thể làm mất bản đã lưu.

### Mẫu của thầy cô

Dự án dựng sẵn chỉ dùng `chdexam.sty` để minh họa cú pháp; đây **không** phải bản sao `ex_test` hoặc `ex_text`. Để thử bộ đề thật, thêm tệp chính `.tex`, tệp `.sty/.cls`, ảnh và font cần thiết. Giữ đúng tên và đường dẫn. Gói sinh ảnh bằng script ngoài, shell escape và các công cụ ngoài trình duyệt không thuộc phạm vi hỗ trợ.

### Tính năng thử nghiệm

- Soạn nhiều tệp, biên dịch PDF, dừng và đọc log, tự lưu IndexedDB, mở/đóng gói dự án ZIP.
- Đọc cấu trúc thông dụng `ex`/`bt`, nhận dạng mã, lưu và lọc ngân hàng, thống kê ma trận và phát hiện thân câu trùng.
- Mã đề theo seed, khóa mẫu có phụ thuộc nhận dạng được (không suy luận được mọi tham chiếu); đáp án CSV, bộ đề và tệp phụ ZIP. Tệp LaTeX trộn và ZIP có đáp án, chỉ dành cho giáo viên.
- Phiếu luyện tập 12 TN, 4 Đ/S, 6 TLN. Không tương thích mặc định với phần mềm chấm camera.
- Hình đồ thị 2D, khối 3D có thể xoay, mã TikZ và SVG tải xuống.
- Xuất Word với Equation sửa được cho toán thông dụng, không nhúng TikZ. HTML trình chiếu có ghi chú và đồng hồ, không phải hệ thống thi bảo mật.

### Giới hạn chất lượng

Parser không chạy macro LaTeX. Gói tùy biến/cú pháp lạ cần duyệt. Đọc lại đề và đáp án sau khi trộn; nội dung có các cụm “tất cả đáp án trên” hoặc phụ thuộc thứ tự nên khóa bằng %[giuy]. Không dùng HTML như một hệ thống thi an toàn.

Chưa có tích hợp OMR camera, đồng bộ Drive, OCR/AI, cầu nối TeX desktop, đồng bộ điểm từ PDF sang con trỏ nguồn, kho đề/đa mẫu của bên ngoài hoặc tính năng cộng tác. Không có cam kết tương thích tuyệt đối với mọi gói TeX.

## Triển khai

Có thể phục vụ thư mục gốc bằng hosting tĩnh hỗ trợ `.mjs`. Chạy `npm run build` để lấy bộ máy TeX Live đã ghim phiên bản, kiểm tra SHA-256 và tạo `dist/`. GitHub Pages: đưa thư mục `dist/` lên bằng GitHub Actions (gói và độ hiển thị repo phải hỗ trợ). Vercel: import repo, Framework Preset `Other`; `vercel.json` đặt sẵn lệnh build và thư mục đầu ra, không dùng API function để chạy LaTeX. Không đưa đề thi chưa công bố, khóa API, hoặc tệp không có quyền phân phối vào repository hay hosting.

## Kiểm thử

```sh
node --test tests/*.test.mjs
```

Các bài kiểm thử ZIP dùng `unzip`; kiểm thử XML/Word có thể dùng Python và Pandoc nếu có.

Bản workflow Pages nằm ở `deploy/pages.yml`; chỉ đặt vào `.github/workflows/pages.yml` sau khi thiết lập Pages trên repo.

## Gói LaTeX cá nhân

Vào **Gói LaTeX** → **Thêm .sty / .cls / ZIP**. Các tệp được lưu trong IndexedDB của trình duyệt này. Giữ dòng `\usepackage{ex_test}` hoặc gói tương ứng trong tài liệu; ChdTex sẽ gắn các gói đã lưu khi biên dịch. Tệp cùng đường dẫn trong dự án được ưu tiên. File gói không tự đồng bộ qua máy khác hoặc sao lưu cùng JSON của dự án; có thể tải bộ gói ZIP riêng. ChdTex không phát hành lại các bản `ex_test.sty` chưa rõ quyền phân phối.

## Bản mở rộng

- Thư viện mẫu và đoạn mã cá nhân, đọc ngân hàng từ nhiều tệp .tex; ma trận CSV và đối chiếu chỉ tiêu theo khối câu.
- Chuyển văn bản có số câu và đáp án rõ ràng thành LaTeX, không dùng AI. Moodle XML nhập được các dạng thông dụng; các mệnh đề Đ/S tách riêng không giữ cách tính điểm nhóm.
- Trình chiếu HTML ngoại tuyến sử dụng MathML cho công thức phổ biến, có hẹn giờ và ghi chú. Bản học sinh không chứa đáp án được tách bởi trình phân tích; không đưa bản giáo viên cho học sinh. Dùng PDF cho hình TikZ và bảng phức tạp.
- Biên dịch nhiều mã ra PDF và tải ZIP. In phiếu A4 tùy chỉnh, chấm theo CSV của bộ câu trả lời và khóa đáp án phù hợp (không quét phiếu ảnh).
