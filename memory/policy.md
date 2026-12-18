# Quy trình bộ nhớ

## Trạng thái
- `proposed`: ghi nhận mới, chưa dùng như quy tắc.
- `verified`: đã kiểm chứng bằng nguồn cụ thể và được chấp nhận đưa vào bộ nhớ chính.
- `stale`: nguồn hoặc điều kiện đã đổi, cần xác minh lại.
- `superseded`: đã có ghi chú thay thế; giữ liên kết để truy vết.

Kiểm chứng kỹ thuật và chấp nhận một quyết định là hai việc khác nhau. Test pass không chứng minh người dùng đã chọn một chính sách sản phẩm.

## Ghi và đọc
- Tên file: `YYYYMMDD-HHMMSS-task-slug.md`; nếu trùng, thêm hậu tố. Ngày giờ dùng thời điểm thực tế kèm múi giờ trong nội dung.
- Mỗi ghi chú nêu phạm vi, phát biểu, bằng chứng, phản chứng/giới hạn và commit đã kiểm tra. Repo chưa có commit thì ghi rõ; không tạo SHA giả.
- Nếu working tree bẩn, ghi các đường dẫn liên quan và trạng thái chưa commit; SHA HEAD một mình không mô tả bằng chứng đó.
- Tham chiếu đường dẫn tương đối và tên test; không chép dữ liệu nhạy cảm vào log hoặc memory.
- Trước khi dựa vào ghi chú `verified`, kiểm tra nguồn còn tồn tại và không có thay đổi liên quan làm mất hiệu lực.
- Ghi chú trong sessions chỉ phục vụ tiếp tục tác vụ. Không thăng cấp thành quy tắc nếu chưa kiểm chứng.

## Hợp nhất
Mặc định tạo báo cáo và patch đề xuất trong `maintenance/`, giữ nguyên các ghi chú chính. Khi người dùng yêu cầu áp dụng đề xuất cụ thể, cập nhật các ghi chú và index, giữ lịch sử thay thế. Không sửa chính sách quyền, AGENTS.md hay skills nếu yêu cầu không bao gồm những thay đổi đó.

Không có scheduler trong bản này. Chạy bảo trì theo yêu cầu hoặc cấu hình lịch riêng sau khi chọn repo và môi trường thực thi.
