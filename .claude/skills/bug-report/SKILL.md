---
name: bug-report
description: Viết bug report tiếng Việt cho MyShop hoặc My Coffee. Dùng khi người dùng mô tả một lỗi của app, ví dụ "bấm nút không chạy", "tổng tiền sai", "trang hiển thị lệch", hoặc yêu cầu viết bug report. Chỉ viết report, không sửa code.
---

# Bug report

Viết bug report từ mô tả lỗi của người dùng. Kết quả là report trong khung chat, không phải bản sửa lỗi.

## Nguyên tắc

- **Không đoán.** Chỉ ghi điều người dùng đã nói hoặc có trong bằng chứng họ gửi (ảnh, log, video). Không tự điền trình duyệt, thiết bị, bước thao tác hay nguyên nhân.
- **Không sửa code.** Không sửa file, tạo branch, commit hay tạo issue. Được đọc code để gọi đúng tên màn hình, nút bấm, nhưng không lấy code thay cho lời người dùng và không ghi suy đoán nguyên nhân vào report.
- **Không để lộ thông tin cá nhân.** Repo đang public: che tên, số điện thoại, email thật của khách trong report, và nhắc người dùng che trong ảnh trước khi đăng.

## Các bước

1. Đối chiếu mô tả với các mục trong mẫu bên dưới.
2. Nếu thiếu mục nào, hỏi tất cả các mục còn thiếu trong một lần, câu hỏi ngắn và cụ thể. Chưa viết report, chờ người dùng trả lời. Không hỏi lại điều đã có.
3. Nếu người dùng nói không biết hoặc không có, ghi "Không rõ" hoặc "Không có" ở mục đó, không hỏi lại nữa.
4. Khi đủ thông tin, viết report theo mẫu rồi dừng.

Cần có cho từng mục:

- **Tiêu đề:** tự viết từ mô tả, gồm trang bị lỗi (MyShop hoặc My Coffee), lỗi gì, xảy ra khi nào. Chưa rõ trang nào thì hỏi.
- **Các bước tái hiện:** từng thao tác từ lúc mở trang đến lúc thấy lỗi, kèm dữ liệu đã chọn (món, size, số lượng, bàn, giờ lấy) nếu có liên quan. Hỏi thêm lỗi xảy ra mọi lần hay thỉnh thoảng.
- **Kết quả mong đợi:** điều người dùng cho là đúng.
- **Kết quả thực tế:** điều đã xảy ra, giữ nguyên văn thông báo lỗi nếu có.
- **Môi trường:** thiết bị, hệ điều hành, trình duyệt và phiên bản, thời điểm gặp lỗi (My Coffee thay đổi theo giờ mở cửa).
- **Bằng chứng:** ảnh chụp, video hoặc lỗi trong Console.

## Mẫu

```markdown
# [Trang] Lỗi gì, khi nào

## Các bước tái hiện
1. ...
2. ...

Tần suất: ...

## Kết quả mong đợi
...

## Kết quả thực tế
...

## Môi trường
- Thiết bị: ...
- Hệ điều hành: ...
- Trình duyệt: ...
- Thời điểm: ...

## Bằng chứng
...
```
