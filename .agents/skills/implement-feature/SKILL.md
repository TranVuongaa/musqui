---
name: implement-feature
description: Triển khai tính năng software trong repo với tiêu chí chấp nhận, kiểm tra phù hợp và bàn giao kết quả.
---

# implement-feature

Các đường dẫn `memory/` tính từ repo root. Đọc AGENTS.md áp dụng cho repo trước khi thực hiện.


1. Đọc AGENTS.md, hồ sơ dự án và bộ nhớ liên quan. Tìm luồng code đang thực hiện hành vi tương tự.
2. Xác định tiêu chí chấp nhận từ yêu cầu. Hỏi khi có lựa chọn sản phẩm đáng kể chưa rõ; còn lại tiến hành theo quy ước repo.
3. Thực hiện thay đổi trong phạm vi; giữ tương thích theo yêu cầu. Không tự thêm dependency hay mở rộng kiến trúc nếu không cần.
4. Kiểm tra đường thành công và lỗi quan trọng bằng hạ tầng hiện có; chạy các kiểm tra dự án bắt buộc. Phân biệt lỗi có sẵn với lỗi do thay đổi bằng bằng chứng.
5. Đọc lại diff, nêu kết quả và phần chưa kiểm chứng. Dùng memory-capture nếu có bài học hoặc quyết định hữu ích; không tạo ghi chú chỉ vì đã sửa file.
Không tự commit/push/deploy khi chưa thuộc phạm vi được giao.
