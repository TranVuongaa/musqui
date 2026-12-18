---
name: investigate-bug
description: Điều tra và sửa lỗi software bằng tái hiện, bằng chứng nguyên nhân và kiểm tra hồi quy.
---

# investigate-bug

Các đường dẫn `memory/` tính từ repo root. Đọc AGENTS.md áp dụng cho repo trước khi thực hiện.


1. Xác định hành vi thực tế, mong đợi, điều kiện xảy ra và phạm vi ảnh hưởng. Tìm test, log và ghi chú liên quan; không coi giả thuyết cũ là nguyên nhân đã xác nhận.
2. Tái hiện bằng trường hợp nhỏ hoặc bằng chứng có sẵn. Nếu không tái hiện được, nói rõ và thu thập bằng chứng trước khi khẳng định.
3. Lập giả thuyết và kiểm tra từng giả thuyết bằng quan sát cụ thể. Sau hai lần cùng hướng không có dữ kiện mới, đổi hướng hoặc báo trở ngại.
4. Sửa nguyên nhân với phạm vi phù hợp. Với lỗi hành vi, tạo kiểm thử hồi quy khi có hạ tầng; xác nhận test bắt được lỗi trước sửa và pass sau sửa khi khả thi.
5. Chạy kiểm tra liên quan, báo nguyên nhân, thay đổi, bằng chứng và giới hạn. Chỉ ghi bài học có thể tái sử dụng vào proposals.
