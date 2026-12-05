# ChdTex

Xưởng LaTeX tiếng Việt cho giáo viên Toán. Ứng dụng tĩnh, mã đề xử lý trên thiết bị. Thiết kế và mã ứng dụng độc lập; không dùng mã nguồn hay nội dung độc quyền từ S.Tex.

## Chạy ở máy cá nhân

Cần phục vụ qua HTTP, không mở bằng `file://`:

```sh
npm run build
python3 -m http.server 8080 --directory dist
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

Không tương thích mặc định với phiếu OMR bên ngoài và chưa có chấm ảnh hàng loạt, cầu nối TeX tự động trên máy hoặc tính năng cộng tác. Không có cam kết tương thích tuyệt đối với mọi gói TeX.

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

## ChdTex 0.3

- **Đọc phiếu ảnh:** ở mục Phiếu trả lời, dùng **mẫu bốn mốc riêng của ChdTex**, không phải mẫu phiếu in tùy chỉnh hay mẫu S.Tex. In 100%, chụp ảnh toàn trang, chọn bốn mốc và kiểm tra ô mờ/đánh kép. TLN nhập tay. Chỉ dùng điểm sau khi giáo viên duyệt; nhận dạng được kiểm tra với ảnh kết xuất từ bản in và mô phỏng góc chụp, chưa thực nghiệm trên ảnh điện thoại thật.
- **OCR:** ảnh JPG/PNG/WebP xử lý trên thiết bị bằng Tesseract (Việt/Anh), người dùng duyệt trước khi đưa vào ô chuyển đổi. Không đọc tốt chữ viết tay hay tự tạo công thức LaTeX chính xác.
- **Gemini, tùy chọn:** chỉ gửi văn bản trong ô chuyển đổi khi người dùng bấm và xác nhận. Dùng API key của người dùng, nhập trực tiếp tại UI; khóa không lưu và không gửi ngoài Google Gemini API. Có thể tính phí theo tài khoản. Kiểm thử giả lập; không xác nhận tài khoản thật hoặc mô hình mặc định luôn khả dụng.
- **Drive, tùy chọn:** dùng OAuth Web Client ID do chủ dự án tạo, bật Google Drive API, thiết lập consent screen và thêm origin `https://aichanduc.github.io` (không có đường dẫn `/chdlatex/`). ChdTex xin quyền `drive.file`, chỉ liệt kê/đọc những bản sao đã tạo qua ứng dụng. Không tự đồng bộ; mỗi lượt gửi hoặc nạp đều theo thao tác của người dùng. Kiểm thử API giả lập; cần Client ID và tài khoản thử để kiểm chứng Google thực. [Google Identity](https://developers.google.com/identity/oauth2/web/guides/use-token-model) · [Quyền Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
- **PDF ↔ mã:** sau khi biên dịch, nút **PDF ↔ mã** mở trình xem có SyncTeX; bấm vào chữ/công thức để về dòng nguồn. **Dòng này → PDF** đánh dấu vị trí trang. Dòng khai báo/chú thích và phần sinh bởi macro có thể không định vị chính xác.
- **TeX trên máy:** **Nhập & Xuất → Chuẩn bị ZIP cho TeX trên máy**, chọn pdfLaTeX, XeLaTeX hay LuaLaTeX, chọn có kèm gói cá nhân không. ZIP có hướng dẫn; chạy bằng bộ TeX cài sẵn. ChdTex không mở cổng hay khởi chạy lệnh từ trình duyệt.
- **Không mạng:** trình duyệt hỗ trợ Service Worker có thể giữ giao diện và bộ máy đã tải. Lần đầu biên dịch/OCR hoặc cần gói mới vẫn cần mạng; không phải toàn bộ TeX Live đã được tải về.

Các tính năng thử nghiệm không áp dụng trực tiếp cho chấm thi chính thức. Luôn duyệt phiếu, khóa đáp án, bản xuất học sinh và PDF trước khi dùng.

### Đề có tệp thân riêng và chấm lại bộ cũ

Thanh **Tệp câu hỏi** độc lập với **Tệp chính** dùng để biên dịch. Ví dụ, đặt `main.tex` chứa phần khai báo và gọi `\input{than-de}`, còn `than-de.tex` chỉ chứa các câu. Khi đó ma trận, trộn và xuất câu hỏi có thể làm việc trên thân đề. Nếu chỉ có một thân đề được gọi trực tiếp, ChdTex tự chọn; nếu có nhiều tệp, chọn tệp cần phân tích. Ghép ZIP/PDF cả bộ chỉ hỗ trợ trường hợp xác định được một nguồn câu hỏi duy nhất; không khai triển macro hoặc tự gộp nhiều nguồn.

Chấm ảnh và chấm CSV dùng cùng khóa người chấm đã chọn. Có thể mở khóa CSV từ trang Phiếu trả lời, từ từng mã ở trang Trộn mã đề hoặc từ ZIP mã đề. Kiểm tra tên tệp khóa và mã đề trước khi chấm: nhiều đợt khác nhau có cùng mã 101.
