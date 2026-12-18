---
name: project-bootstrap
description: Khảo sát repo và khởi tạo hồ sơ bộ nhớ cho dự án software khi mới áp dụng bộ mẫu hoặc khi stack thay đổi.
---

# project-bootstrap

Các đường dẫn `memory/` tính từ repo root. Đọc AGENTS.md áp dụng cho repo trước khi thực hiện.


1. Xác định repo root, đọc hướng dẫn hiện có và trạng thái Git. Không ghi đè hướng dẫn của dự án bằng bộ mẫu.
2. Đọc README, manifests, lockfiles, cấu hình CI/test và entrypoint liên quan. Ghi stack và lệnh có nguồn; chỗ chưa biết để nguyên chưa xác định.
3. Điền `memory/project.md`, `architecture.md`, `conventions.md` từ bằng chứng. Ghi ngày, commit và giới hạn khảo sát.
4. Chỉ chạy lệnh kiểm tra phù hợp, không gây thay đổi dữ liệu ngoài phạm vi. Phân biệt lệnh tìm thấy với lệnh đã chạy thành công. Không tự chạy deploy/migration hay cài dependencies chỉ để điền bảng.
5. Báo kết quả khảo sát và những quyết định thực sự cần người dùng cung cấp. Cập nhật `memory/index.md` nếu thêm ghi chú.
