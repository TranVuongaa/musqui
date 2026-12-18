---
name: review-change
description: Review diff hoặc thay đổi software để tìm lỗi hành vi, hồi quy và thiếu sót kiểm thử; dùng khi được yêu cầu review.
---

# review-change

Các đường dẫn `memory/` tính từ repo root. Đọc AGENTS.md áp dụng cho repo trước khi thực hiện.


1. Xác định phạm vi review: working diff, commit hoặc branch/base do người dùng chỉ định. Nếu không rõ, kiểm tra trạng thái repo trước; hỏi khi có nhiều phạm vi hợp lý. Không tự chọn toàn repo.
2. Đọc yêu cầu, diff, code gọi liên quan và kiểm tra hiện có. Truy vết hành vi thay vì chỉ đánh giá phong cách.
3. Mỗi phát hiện cần mức độ, file/vị trí, tình huống kích hoạt, tác động và bằng chứng. Phân biệt lỗi xác nhận với câu hỏi cần làm rõ.
4. Chạy kiểm tra tập trung nếu phù hợp. Không sửa code trong tác vụ chỉ review trừ khi được yêu cầu.
5. Nếu không có phát hiện, nói rõ cùng phạm vi đã xem và khoảng trống kiểm chứng. Không mô tả review là độc lập nếu dùng cùng phiên đã triển khai.
Có thể dùng phiên Codex mới cho review độc lập; skill này không tự tạo subagent.
