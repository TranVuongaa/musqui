---
name: memory-consolidate
description: Bảo trì hoặc dreaming cho bộ nhớ dự án khi người dùng yêu cầu hợp nhất, kiểm chứng hoặc áp dụng đề xuất bộ nhớ.
---

# memory-consolidate

Các đường dẫn `memory/` tính từ repo root. Đọc AGENTS.md áp dụng cho repo trước khi thực hiện.


1. Đọc `memory/policy.md`, index và trạng thái Git. Xác định phạm vi/commit, chỉ đọc proposals, sessions và ghi chú liên quan; không nạp toàn bộ lịch sử mặc định.
2. Nhóm nội dung trùng, đối chiếu nguồn với code/test/quyết định. Nguồn thiếu hoặc mâu thuẫn thì giữ proposed hoặc đề nghị stale, không tự viết bổ sung như sự thật.
3. Tạo báo cáo riêng trong maintenance: đầu vào, bằng chứng, mục giữ/gộp/thay thế, điều chưa rõ và bản diff đề xuất. Nếu không có đầu vào hữu ích, báo không cần thay đổi.
4. Mặc định không sửa bộ nhớ chính. Nếu người dùng đã yêu cầu áp dụng các đề xuất cụ thể, kiểm tra nguồn vẫn còn phù hợp rồi áp dụng trong phạm vi đó; cập nhật index, trạng thái, nguồn chấp nhận và liên kết supersedes. Không hỏi lại quyền đã có.
5. Không thay đổi code, AGENTS.md, skills, quyền thực thi hoặc dữ liệu ngoài repo trong nhiệm vụ bảo trì bộ nhớ thông thường. Không xóa lịch sử để che mâu thuẫn.
6. Báo những gì đã kiểm chứng, đề xuất/áp dụng và còn tồn đọng. Không tuyên bố mô hình đã tự học hay tự được huấn luyện lại.
