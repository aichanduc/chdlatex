# Đối chiếu tiện ích LaTeX với S.Tex
Rà ngày 07/12/2026. Tham khảo giao diện công khai [S.Tex](https://stex-conictypst.nguyensangnhc.workers.dev/) v2.6.4 và các mô-đun trình duyệt đi kèm. Mẫu, hình xem trước, giao diện và mã trong bản phát hành này đều do ChdTex tạo; không chép tài nguyên của S.Tex.

| Quan sát ở S.Tex | Quyết định cho ChdTex |
| --- | --- |
| Kho mẫu, nhóm Bố cục/Soạn/Công thức, và thanh chèn nhanh; nhiều lệnh mẫu hướng về đề và các gói định dạng riêng | Tách 6 main A4 đa dụng, xem trang biên dịch thật, biết nhóm sử dụng và xem mã rồi mới mở. Tải cả tệp hoặc mở thành tệp mới. Giữ MAIN3 và thư viện đoạn mã hiện có. Không lấy macro của S.Tex. |
| Tìm và thay thế trong trình soạn | Có Tìm & thay nguyên văn cho tệp hiện tại. Dấu gạch chéo, dấu ngoặc và ký tự TeX không bị hiểu là biểu thức chính quy. Có xác nhận thay tất cả và hoàn tác lần thay gần nhất. |
| PDF sống, Dịch 1 câu; xem nhanh và danh sách lỗi/mục lục | Giữ biên dịch PDF cục bộ, mặc định tức thời, nhật ký lỗi và SyncTeX. Dịch một vùng chọn bất kỳ cần xử lý đầy đủ khai báo/các tệp phụ, không bê nguyên cơ chế một câu hỏi. |
| Chèn hình, tải TeX/ZIP, sổ tay lệnh | Giữ xưởng TikZ và ví dụ học LaTeX; bổ sung tệp hình hoàn chỉnh dùng bên ngoài, không bắt cài ChdTex. Nút Sao chép TikZ vẫn giữ đoạn mã rời. |
| Bảng gõ, gợi ý lệnh, vùng gập, thanh nhập ký hiệu tùy chỉnh | Ý tưởng đáng khảo sát tiếp cho phần soạn LaTeX; không cần khôi phục luồng soạn đề để làm chúng. |
| Xuất Word, trình chiếu, đồng bộ Drive | Không thay cơ chế biên dịch hay gửi nguồn ra dịch vụ khác. Nếu bổ sung, cần xử lý riêng độ trung thực của công thức/hình và quy trình đồng ý chia sẻ. |
| Ngân hàng câu hỏi, trộn đề, phiếu chấm, phòng thi | Ngoài phạm vi LaTeX của ChdTex. |
