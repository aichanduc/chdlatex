# ChdTex Studio
Xưởng LaTeX & TikZ tiếng Việt, chạy trong trình duyệt. [Mở ChdTex](https://aichanduc.github.io/chdlatex/).

- **Soạn LaTeX:** dán văn bản TeX, một hình TikZ hoặc lệnh vẽ rời. **Biên dịch tức thời** bật sẵn: PDF cập nhật sau một nhịp ngừng gõ. Bỏ chọn để dùng nút **Biên dịch PDF** hoặc Ctrl/⌘ + Enter; lựa chọn được ghi nhớ trong trình duyệt. ChdTex bọc mã lúc biên dịch; tài liệu đã có `\documentclass` được giữ nguyên. Dùng **Hiện mã đầy đủ** khi muốn ghi phần khai báo vào tệp. Có quản lý nhiều tệp, nhật ký lỗi, dừng biên dịch và SyncTeX để đi giữa PDF và mã. **Tìm & thay** khớp nguyên văn trong tệp đang sửa, có xác nhận trước khi thay tất cả và hoàn tác lần thay gần nhất.
- **Mẫu & Đoạn mã:** lọc **Main có xem trước** để chọn 6 main A4 của CHĐ: chuyên đề, sổ tay, phiếu hoạt động, hình học, thống kê và trang bìa. Ảnh xem trước lấy từ PDF biên dịch thật. **Mở tệp mới** giữ các tệp cũ trong dự án; **Tải .tex** lấy tài liệu hoàn chỉnh. Cũng có mẫu công thức, bảng, hình và sơ đồ. Có mẫu sổ tay A4 lấy cảm hứng từ cấu trúc MAIN3 và mẫu PDF TikZ cắt sát hình. Xem mã trước khi mở; lưu mẫu riêng. **Học LaTeX** có 60 dạng Toán trong 7 nhóm, tìm được bằng từ khóa: biểu thức, đại số, hàm số, giải tích, hình học, xác suất–thống kê và trình bày. Mỗi dạng có dữ liệu mẫu, trường nhập riêng, mã tiêu chuẩn để sao chép hoặc chèn. Công cụ trình bày ký hiệu, không giải bài.
- **Hình học & TikZ:** dựng, chỉnh và ghép nhiều lớp hình, nhập tham số đồ thị, xoay hình chiếu không gian và xuất TikZ, SVG, JSON. Có thể chèn TikZ vào dự án đang mở. Đây là trình dựng dựa trên mẫu, không phải hệ hình học ràng buộc hay trình phân tích TikZ nhập vào. Đồ thị xuất bằng công thức PGFPlots; cần rà lại miền, cận và các điểm đặc biệt.
- **AI → LaTeX:** tạo mã từ văn bản, ảnh, PDF hoặc Word .docx, dùng khóa cá nhân của Google Gemini, OpenRouter hoặc DeepSeek. Duyệt kết quả, mở thành tệp mới hoặc tải .tex.
- **Lưu & xuất:** dữ liệu dự án và gói riêng ở trình duyệt. Tải ZIP/JSON để giữ bản sao. Bản ZIP dành cho TeX trên máy có hướng dẫn; ChdTex không tự cài hay chạy chương trình bên ngoài.

Trên màn hình rộng, kéo thanh giữa **Mã nguồn** và **Bản in PDF** để đổi độ rộng; nhấp đúp để chia đều. Có thể chọn thanh bằng Tab, dùng ←/→ để chỉnh hoặc Enter để chia đều. ChdTex nhớ tỉ lệ trên trình duyệt.

Bấm nút **Menu công cụ** để thu/mở cột trái. Trên điện thoại, chọn mục hoặc bấm vùng tối để đóng menu.

## Dán văn bản và Markdown có công thức

Trong **Soạn LaTeX**, dán văn bản có tiêu đề, danh sách, chữ đậm, mã nội dòng và công thức LaTeX như `$x^2$` hoặc `\(x^2\)`. **Tự nhận diện** xử lý các dấu hiệu quen thuộc; chọn **Văn bản / Markdown + Toán** để ép xử lý văn bản thường hoặc khi tự nhận diện không khớp. **LaTeX nguyên văn** vẫn tự bọc đoạn TeX rời, nhưng không diễn giải Markdown. Tài liệu LaTeX hoàn chỉnh không bị chuyển.

Trang chỉ tạo mã LaTeX và preamble cho lần biên dịch, không ghi đè nội dung đã dán. Dùng **Chuyển thành LaTeX** nếu muốn lưu mã đầy đủ. Các khối công thức nhiều dòng `\[...\]`, `$$...$$` và khối code `math` / `latex` / `tex` chứa một công thức có thể hiển thị trực tiếp. Khối code thường và tài liệu LaTeX hoàn chỉnh nằm trong hàng rào code được in như mã, không chạy. Đây là bộ xử lý Markdown cơ bản, không hỗ trợ HTML, bảng Markdown hay danh sách lồng nhau.

## Đề Word → LaTeX

Chọn tệp .docx (tới 16 MB) trong **Đề Word → LaTeX**. Gõ số câu bằng tay theo mẫu `Câu 1.`; dùng `[MC]`, `[TF]`, `[SA]`, `[TL]`, `[MATCH]` nếu cần. Công cụ xử lý cục bộ, giữ thứ tự và đọc các dấu gạch chân/đỏ trên nhãn đáp án, dấu `*`, dòng `Đáp án:`, và các bảng đáp án rõ cấu trúc. Không xác định đúng sai bằng cách giải đề. Xem bảng cảnh báo trước khi xuất.

Câu chùm nhận số con `Câu 6.1.` hoặc cặp thẻ nhóm. Với `[MATCH]`, dùng `Cột A:` đánh số, `Cột B:` đánh chữ, và khóa `1-B, 2-A`. Công thức Word Equation được chuyển sang mã; ảnh PNG/JPEG được giữ trong ZIP. Không OCR, không tự dựng TikZ và không hỗ trợ MathType dạng đối tượng cũ. Tệp .tex chứa thân đề; dùng với main ex_test để giữ định dạng trên máy, hoặc xem nhanh bằng bộ tương thích ChdTex. Tệp đang soạn không bị ghi đè.

## Gói LaTeX
Bộ máy TeX Live/pdfLaTeX có các gói chuẩn như TikZ, PGFPlots, amsmath, tkz-euclide, tkz-tab, diagbox và font VnTeX. Bản `tkz-linknodes` của Alain Matthes lấy nguyên từ [CTAN](https://ctan.org/pkg/tkz-linknodes); [toàn bộ ZIP gốc](https://aichanduc.github.io/chdlatex/packages/ctan-tkz-linknodes.zip) có mã và thông báo LPPL. [PGFPlots](https://ctan.org/pkg/pgfplots) có [mã nguồn và giấy phép tại dự án gốc](https://github.com/pgf-tikz/pgfplots). [Diagbox](https://ctan.org/pkg/diagbox) hỗ trợ lệnh `\slashbox` và `\backslashbox`; ChdTex có một tệp nối nhỏ cho tài liệu cũ gọi `\usepackage{slashbox}`, không phải bản slashbox gốc.

Các gói dùng chung không cần tải lên: `tkz-linknodes` bản CTAN, tệp nối tên `slashbox` sang `diagbox`, và tệp nối tên `tkz-tab-vn` sang `tkz-tab` cho cú pháp chuẩn. Các tệp nối không thay thế toàn bộ hành vi của gói gốc. `chdexam` là bộ tương thích tự viết cho đoạn đề cơ bản (trắc nghiệm, đúng/sai, trả lời ngắn và lời giải), không phải `ex_test`. Tài liệu gọi đích danh `ex_test` vẫn cần đúng gói. Bản gốc `ex_test.sty`, `tkz-tab-vn.sty` và `slashbox.sty` chưa xác minh được quyền đăng lại. Người dùng có thể thêm bản của mình ở **Gói LaTeX → Thêm .sty / .cls / ZIP**. Tệp dự án ưu tiên hơn gói cá nhân; gói cá nhân ưu tiên hơn gói có sẵn.

**Hiện mã đầy đủ** và ZIP biên dịch trên máy dùng `ex_test` cho đoạn đề được nhận diện, kể cả khi gói chưa được cài. ChdTex cảnh báo trước khi tạo mã cần gói gốc. PDF xem thử từ đoạn rời vẫn có thể dùng bộ tương thích; nó không bị ghi vào tệp xuất. Với tệp cũ có khai báo đơn `chdexam`, bấm **Dùng ex_test thật** để đổi sau khi xác nhận.

## Chạy và kiểm thử
```sh
npm test
npm run build
python3 -m http.server 8080 --directory dist
```
Mở http://localhost:8080/. Build tải và kiểm SHA-256 bộ máy và các tài nguyên đã ghim. GitHub Pages triển khai thư mục `dist/` bằng workflow của repo. Vercel có thể dùng lệnh build và thư mục đầu ra tương tự.

Mã nguồn, ảnh và PDF không gửi tới máy chủ để biên dịch. Tài nguyên bộ máy tải từ cùng hosting; tên gói cần tìm có thể xuất hiện trong nhật ký HTTP. Sau lần tải đầu, các tài nguyên đã cache có thể dùng ngoại tuyến, tùy dung lượng trình duyệt. Không hỗ trợ XeLaTeX/LuaLaTeX trực tiếp trên web, shell escape hay tất cả gói TeX tùy chỉnh.

## AI → LaTeX: dữ liệu nào được gửi?
- Có thể tách lớp chữ PDF hoặc đọc Word .docx tại chỗ. Phần chữ đã duyệt là phần được gửi; Word gốc không được tải lên. Tính năng tách cục bộ không OCR bản scan, không giữ đầy đủ định dạng Word và không gửi hình nhúng Word.
- Chế độ ảnh/PDF trực tiếp gửi đúng một tệp đã chọn tới nhà cung cấp khi người dùng xác nhận. Chọn model có thị giác cho ảnh; với PDF dùng Gemini hoặc OpenRouter (chế độ PDF gốc phụ thuộc model). Kết nối DeepSeek không gửi PDF nguyên tệp.
- Khóa gửi thẳng tới API đã chọn, không vào URL, ZIP, kho LaTeX, log hay máy chủ ChdTex. Chỉ lưu khóa nếu bật checkbox, trong bộ nhớ cục bộ của trình duyệt, không mã hóa. Dùng khóa riêng có giới hạn chi phí và không lưu trên máy dùng chung. Nút Xóa khóa gỡ khóa đã lưu cho nhà cung cấp đang chọn.
- Mã AI không được biên dịch tại màn hình AI. Chỉ sau khi bạn mở bản nháp trong trình soạn, chế độ **Biên dịch tức thời** (nếu bật) mới chạy. Đối chiếu công thức, tọa độ, tỉ lệ, nhãn và những chỗ không rõ trước khi chạy. Kết quả TikZ không phải bản vẽ được đo chính xác từ ảnh.
- Trang Pages không có proxy để xử lý CORS hoặc bỏ qua giới hạn của API. Model, quyền truy cập và giá phụ thuộc tài khoản. [Gemini](https://ai.google.dev/gemini-api/docs/document-processing) · [OpenRouter](https://openrouter.ai/docs/guides/overview/multimodal/pdfs) · [DeepSeek](https://api-docs.deepseek.com/).

## Preamble MAIN3
Trong **Soạn LaTeX**, chọn **Cấu hình đoạn rời → MAIN3 · Đầy đủ**. Khi mã chưa có `\documentclass`, ChdTex bọc bằng lớp `book` A4 một mặt, lề 2 cm trên/dưới và 1,5 cm trái/phải. Các gói được kết hợp theo cấu hình mà dự án 2chdrender tham khảo sử dụng:

- Công thức AMS, `mathrsfs`; bố cục `adjustbox`, `fancyhdr`, `graphicx`, `wrapfig`, `enumerate`.
- TikZ, PGFPlots 1.18 (`fillbetween`), `tkz-euclide`, `tikz-3dplot`, `tkz-tab`, `tkz-linknodes`, và các thư viện vẽ như `calc`, `intersections`, `angles`, `quotes`, `positioning`, `decorations` và `patterns`.
- FontAwesome và bảng ô chéo `diagbox` (hỗ trợ lệnh cũ của slashbox). Nếu có `tkz-tab-vn.sty` trong dự án hoặc kho riêng, ChdTex ưu tiên bản đó cho đoạn rời. Tùy chọn **Toán Fourier NC** dùng kiểu chữ Toán Fourier, còn văn bản tiếng Việt dùng T5/VnTeX.
- **Chế độ ex_test** hoạt động ở cả **Tự nhận diện**, **MAIN3** và tài liệu đầy đủ. Chọn **Đề · Ẩn lời giải [dethi]** (mặc định), **Hiện lời giải [loigiai]**, hoặc **Theo mã nguồn** để dùng tùy chọn gốc. Chế độ Đề/Lời giải thay tùy chọn cạnh tranh trên bản biên dịch; không ghi đè tệp đang sửa. Gói ex_test thực chỉ được dùng khi đã có trong dự án hoặc kho gói cá nhân. Nếu chưa nạp, mẫu tối giản không thay thế định dạng đầy đủ của ex_test.

**Hiện mã đầy đủ** chèn phần khai báo vào tệp khi muốn tự chỉnh hoặc mang sang máy khác. File đã có `\documentclass` không bị sửa. ChdTex không chạy PHP của dự án tham khảo và không gửi nguồn sang TeXLive.net.

## Xưởng Hình học & TikZ 0.6
- **Hình phẳng & không gian:** ghép nhiều lớp hình. Kéo trực tiếp lên khối để xoay; dùng chế độ kéo để di chuyển nếu muốn giữ góc. Có thanh chỉnh góc quay, tên từng đỉnh và chế độ nét khuất. Mã xuất khai báo các đỉnh một lần bằng `\coordinate`; cạnh tham chiếu tên đỉnh. Khối đa diện dùng tọa độ ba chiều và vectơ chiếu rõ ràng; PDF là hình chiếu tĩnh theo góc đã chọn. Các khối tròn có thể dùng đường cong lấy mẫu cho hình chiếu.
- Với mẫu **Hình chiếu điểm trong Oxyz**, sửa ba giá trị `ChdMx`, `ChdMy`, `ChdMz` trong lớp TikZ. Hình chiếu trên Oxy và hai đường dóng cập nhật theo cùng tọa độ. Đây là tính năng của mã xuất từ 0.6.1 trở lên.
- **Đồ thị hàm số:** bảng hệ số, miền vẽ, điểm đặc biệt và so sánh nhiều đường. Mẫu phổ thông gồm đa thức, phân thức, lượng giác, căn, mũ, logarit, trị tuyệt đối và từng đoạn. Mã dùng công thức PGFPlots với miền riêng theo nhánh, không nối nét qua tiệm cận. Không phải bộ giải đồ thị cho mọi biểu thức tùy ý.
- **Sơ đồ & bảng:** sửa dữ liệu cho sơ đồ quy trình, cây xác suất, Venn, trục khoảng, bảng số liệu, biểu đồ cột, histogram, biểu đồ tròn, phân tán, bảng xét dấu và bảng biến thiên. Histogram dùng mật độ để diện tích cột biểu diễn tần số. Cây xác suất kiểm tra tổng từng cặp nhánh; bảng biến thiên đối chiếu các dấu và giá trị nhập.
- **Tải .tex hoàn chỉnh** ở Hình phẳng & không gian đóng gói hình trong tài liệu LaTeX tiêu chuẩn, dùng được ngoài ChdTex nếu có các gói cần thiết (gồm VnTeX với tiếng Việt); **Sao chép TikZ** vẫn lấy đoạn vẽ rời.
- **Chèn mã** giữ nội dung dự án hiện tại, bổ sung gói cần thiết khi xác định được. Vẫn dùng pdfLaTeX trong trình duyệt, không tải nguồn hay bản vẽ lên máy chủ.

Xem [ghi chú đối chiếu tiện ích LaTeX với S.Tex](docs/stex-latex-review.md).
