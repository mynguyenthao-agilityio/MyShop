# CLAUDE.md

File này hướng dẫn Claude Code khi làm việc với code trong repo này.

## Tổng quan

Repo gồm hai trang web tĩnh, độc lập với nhau, viết bằng HTML, CSS và JavaScript thuần:

- Thư mục gốc (`index.html`, `style.css`, `app.js`): **MyShop**, trang bán hàng có tìm kiếm và giỏ hàng.
- `my-coffee/`: **My Coffee**, menu quán cà phê có size S/M/L và giỏ hàng.

Hai trang không dùng chung file nào. Sửa trang này không ảnh hưởng trang kia.

## Chạy và kiểm tra

Không có bước cài đặt, build, lint hay test tự động. Mở thẳng `index.html` hoặc `my-coffee/index.html` bằng trình duyệt.

Trang phải chạy được qua `file://`, nên dùng `<script src>` thường. Không dùng ES module (`import`/`export`) hay `fetch` file trong repo, vì trình duyệt chặn khi mở bằng `file://`.

## Cách code hoạt động

Cả hai `app.js` theo cùng một luồng: dữ liệu khai báo ở đầu file, giỏ hàng nằm trong biến `cart`, mỗi lần đổi giỏ thì lưu vào `localStorage` rồi vẽ lại bằng `innerHTML`. Sự kiện click gắn ở phần tử cha (hoặc `document`) và đọc `data-*`, nên nút được vẽ lại vẫn hoạt động.

Giỏ chỉ lưu `{ mã: số lượng }`, không lưu giá. Giá luôn lấy từ danh sách sản phẩm.

| | MyShop | My Coffee |
|---|---|---|
| Dữ liệu | `PRODUCTS` | `MENU`, `SIZES` |
| Khóa `localStorage` | `myshop-cart` | `my-coffee-cart` |
| Mã trong giỏ | `id` sản phẩm | `id:size` (`cafe-sua:M`), hoặc `id` nếu món không có size |

Riêng My Coffee:

- `price` trong `MENU` là giá size S. `SIZES` là số tiền cộng thêm cho từng size.
- `PRODUCTS` được tạo tự động từ `MENU` và `SIZES`, không sửa trực tiếp.
- Đổi `id` của món sẽ làm món đó biến mất khỏi giỏ đã lưu của khách.
- Lựa chọn tại quán hay mang về (`dine-in`, `takeaway`) lưu riêng ở khóa `my-coffee-order-type`, mặc định là tại quán.
- Tại quán: chọn bàn 1 đến `TABLE_COUNT`, chỉ mở từ `DINE_IN_OPEN` (06:00) đến trước `DINE_IN_CLOSE` (17:00), ngoài giờ thì khóa nút và chuyển sang mang về, trước giờ mở có dòng giải thích `#dine-in-note`. Mang về: chọn ngày giờ lấy theo các hằng số `PICKUP_*`, hết giờ hôm nay thì chuyển sang ngày mai và hiện dòng giải thích `#pickup-note`. Bàn và ngày giờ không lưu lại khi tải trang.
- Đặt hàng có ba màn hình trong cùng trang: `#shop`, `#review`, `#done`, đổi bằng `showView()`. Mang về bắt buộc có tên và số điện thoại đúng 10 số, bắt đầu bằng số 0 (không nhận `+84`), kiểm tra trong `checkContact()`. Ô số điện thoại chỉ nhận chữ số và khóa ở 10 số, khi dán thì tự bỏ dấu cách, chấm, gạch ngang. Nút "Xác nhận đặt" khóa đến khi có tên và đủ 10 số (`updateConfirmButton()`), đơn tại quán thì luôn mở. Lúc xác nhận sẽ kiểm tra lại giờ, nếu đã quá giờ thì đưa khách về giỏ. Nút "Đặt đơn mới" gọi `resetShop()` để đưa mọi lựa chọn về ban đầu.
- Đơn vừa đặt (mã, món, tên, số điện thoại) lưu ở `sessionStorage`, khóa `my-coffee-last-order`, để tải lại trang không mất mã. Tên, số điện thoại và ghi chú là nội dung khách nhập, chỉ hiển thị bằng `textContent`.
- Ngày giờ luôn theo giờ Việt Nam (UTC+7), không theo múi giờ máy khách. Lấy giờ hiện tại bằng `shopNow()` và chỉ đọc bằng `getUTC...` hoặc `toISOString`.
- CSS viết cho điện thoại trước, màn hình rộng nằm trong `@media (min-width: 800px)`.

`innerHTML` chỉ nhận dữ liệu viết sẵn trong code. Nếu hiển thị nội dung do người dùng nhập, dùng `textContent` hoặc escape trước.

## Chưa làm

- My Coffee chưa gửi đơn về quán. Mã đơn chỉ tạo trên máy khách, có thể trùng. Không ghi "đã gửi đơn" trên giao diện khi chưa có phần gửi.
- MyShop chưa có đặt hàng và thanh toán, hình sản phẩm đang dùng tạm emoji.

## Quy ước

- Giữ đơn giản: không thêm framework, thư viện hay công cụ build nếu chưa được yêu cầu.
- Giao diện và comment viết bằng tiếng Việt. Tên biến, tên hàm và commit message viết bằng tiếng Anh.
- Tính năng mới làm trên branch `feature/...`, không commit thẳng vào `main`.
- Repo đang public: không commit mật khẩu, API key hay thông tin cá nhân.
