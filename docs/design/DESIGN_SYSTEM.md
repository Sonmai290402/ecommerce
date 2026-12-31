# Màn hình và quy chuẩn giao diện đề xuất

**D08 · YOLO · [Thiết kế tham khảo trên Stitch](https://stitch.google.com/projects/384160729175727375).** Có thể điều chỉnh bố cục và thao tác để người mua nhìn rõ phom áo, màu, kích cỡ, giá và tình trạng còn hàng trên điện thoại. Tên thương hiệu đã chốt là YOLO. Ảnh thật vẫn chờ duyệt.

## Áp dụng thiết kế YOLO

Các thông số dưới đây lấy từ bản xuất quy chuẩn giao diện của Stitch. Dùng làm điểm xuất phát cho bản mẫu ở [mốc 0](../product/ROADMAP.md). Các màn hình và đường dẫn bên dưới là đề xuất theo nghiệp vụ của dự án.

| Thành phần | Cách áp dụng đề xuất |
|---|---|
| Nhận diện | Dùng `bg-background` cho nền trang, `bg-muted` cho vùng ảnh, `text-foreground` cho nội dung, `text-muted-foreground` cho chữ phụ và `border-border` cho đường phân cách. Nút chính và số lượng trong giỏ dùng `bg-primary text-primary-foreground`. Dùng Be Vietnam Pro cho chữ tiếng Việt. |
| Trang chủ | Đặt tìm kiếm và giỏ ở đầu trang. Từ ảnh chủ đạo, danh mục và sản phẩm mới, khách đi thẳng tới danh sách đã lọc hoặc chi tiết. Chỉ hiển thị liên kết có đích đến và nội dung đã duyệt. |
| Lưới sản phẩm | Ở 390 px, thử hai cột với lề 16 px và khoảng cách 12 px. Ở 1440 px, giới hạn nội dung ở 1280 px. Cho tên dài xuống dòng, giữ giá và trạng thái còn hàng dễ đọc. |
| Chọn nhanh | Nút thêm nhanh trên thẻ sản phẩm mở bảng chọn màu và kích cỡ bằng chuột, thao tác chạm hoặc bàn phím. Khi chưa xác định đủ màu và kích cỡ, dẫn tới bước chọn biến thể. Có thể làm thao tác nhanh sau khi luồng mua từ trang chi tiết đã ổn định. |
| Quản trị | Dùng chung kiểu chữ, màu và biểu mẫu. Ưu tiên tìm theo mã, so sánh số lượng, đọc trạng thái và xác nhận thao tác ảnh hưởng tới kho. |

## Màu trong Tailwind

- Khai báo màu dùng chung tại [globals.css](../../src/app/globals.css) và ánh xạ qua `@theme inline`. Chọn class theo vai trò, tránh viết mã HEX hay màu đánh số trong component. Màu biến thể sản phẩm và giá trị từ bộ chọn màu vẫn lấy từ dữ liệu.
- Dùng `border-input` cho ô nhập, `bg-primary-soft text-primary` cho lựa chọn đang bật và `text-accent` cho liên kết cần nhấn mạnh.
- Dùng `bg-success text-success-foreground` cho trạng thái đang bán, `bg-warning text-warning-foreground` cho bản nháp và `text-destructive` cho thông báo lỗi.

## Ngôn ngữ hiển thị đã chốt

- Dùng tiếng Việt có dấu trên mọi màn hình, kể cả tiêu đề trang, văn bản thay thế ảnh, nhãn trợ năng, thông báo kiểm tra dữ liệu và trang lỗi. Đặt `lang="vi"` cho tài liệu HTML và dùng `vi-VN` để định dạng số, tiền và ngày tháng.
- Dịch cả nhãn mặc định của thư viện như “Trang trước”, “Trang sau” và “Đóng”. Hiển thị “Chờ xác nhận” cho `PENDING` và “Hết hàng” cho `OUT_OF_STOCK`. Không hiển thị trực tiếp mã nội bộ hoặc lỗi kỹ thuật cho người dùng.

## Sơ đồ màn hình P0

| Đường dẫn dự kiến | Nội dung và thao tác chính |
|---|---|
| `/` | Điểm vào danh mục, ảnh đại diện và sản phẩm đang bán. Ô tìm kiếm dễ thấy |
| `/products` | Lưới sản phẩm, tổng kết quả, lọc và sắp xếp. Giữ điều kiện trong URL khi quay lại |
| `/products/[slug]` | Album ảnh, tên, giá, màu, size, chất liệu, chính sách và nút thêm giỏ |
| `/cart` | Ảnh đúng màu, tên, size, số lượng, giá, xóa, tạm tính và bước tiếp theo |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Đăng nhập, đăng ký và đặt lại mật khẩu. Quay về giỏ sau khi đăng nhập từ bước mua |
| `/checkout` | Người nhận, địa chỉ, ghi chú, chi tiết tiền và nút “Đặt hàng COD” cố định bên dưới trên điện thoại |
| `/account`, `/account/orders`, `/account/orders/[code]` | Hồ sơ, lịch sử, chi tiết, trạng thái giao và điều kiện hủy. Sau đặt hàng mở `/account/orders/[code]?success=1` với xác nhận và liên kết đến danh sách hoặc chi tiết |
| `/policies/shipping`, `/policies/returns` | Chính sách và thông tin liên hệ đã được cửa hàng duyệt |
| `/admin` | Đơn cần xử lý, SKU hết hàng và tổng COD đã thu |
| `/admin/categories`, `/admin/products`, `/admin/products/new`, `/admin/products/[id]` | Quản lý danh mục, thông tin mẫu áo, ảnh theo màu và ma trận biến thể |
| `/admin/inventory` | Tìm SKU, xem số có thể bán, điều chỉnh có lý do và xem lịch sử |
| `/admin/orders`, `/admin/orders/[code]` | Lọc, xem chi tiết, thao tác hợp lệ theo trạng thái và ghi số hàng hoàn thực nhận |

Nhân viên vào thẳng `/admin/orders` và chỉ thấy danh sách, chi tiết cùng các thao tác được phép theo BR06. Ẩn nút hủy, điều hướng quản lý sản phẩm, kho và tổng quan. Quản trị viên nhập một giá trên biểu mẫu sản phẩm, bảng biến thể cho nhập số lượng theo từng màu, kích cỡ và hiển thị tổng tồn. Khi sửa số lượng cũ, hiển thị giá trị trước khi sửa và ô lý do điều chỉnh.

## Màn hình chọn áo

Hiển thị giá chung ngay cả khi chưa chọn biến thể. Đổi màu hoặc kích cỡ giữ nguyên giá. Trên điện thoại, đặt album trước thông tin mua. Trên máy tính, đặt album bên trái và thông tin mua bên phải. Ảnh đầu cho thấy toàn bộ phom, ảnh tiếp theo cho thấy chất liệu và đường may.

| Tình huống | Phản hồi giao diện |
|---|---|
| Chưa chọn đủ màu và size | Ghi rõ lựa chọn còn thiếu trước khi thêm giỏ |
| Đổi màu khiến size cũ không tồn tại | Xóa lựa chọn size, cập nhật ảnh, mời chọn lại. Không tự đổi sang size gần nhất |
| Biến thể có nhưng hết | Giữ tên size, đánh dấu hết hàng và vô hiệu hóa mua |
| Giỏ có sản phẩm đổi giá | Hiện giá cũ, giá mới và tổng mới để người mua xác nhận lại |
| Không tìm thấy kết quả | Hiện bộ lọc đang áp dụng và nút bỏ lọc |
| Đang gửi đơn | Khóa nút tránh bấm lặp. Khi mất kết nối, cho thử lại cùng yêu cầu |

## Quy ước hình ảnh và chữ

- Trạng thái lỗi hoặc hết hàng luôn có chữ đi kèm. Đảm bảo người dùng phân biệt được lựa chọn khi không nhận biết màu sắc.
- Ảnh thẻ sản phẩm tỷ lệ 4:5, giữ thứ tự khung ảnh khi tải. Mỗi ảnh có mô tả nội dung và màu. Miếng chọn màu kèm tên, trạng thái chọn nhìn thấy được bằng bàn phím.
- Dùng font hỗ trợ đầy đủ dấu tiếng Việt. Đề xuất chữ nội dung 16 px, khoảng cách theo bội số 4 px, nút thao tác chính cao tối thiểu 44 px.
- Hiển thị tiền theo dạng 350.000 đ, không có phần thập phân. Tạm ẩn hướng dẫn kích cỡ dùng chung (D22).
- Ưu tiên hai cột sản phẩm trên điện thoại và bốn cột trên màn hình rộng khi đủ chỗ. Kiểm tra tên dài, ảnh lỗi, bàn phím mở và nút đặt hàng ở chiều rộng 360 px.

## Trang quản trị

Dùng bảng trên màn hình rộng, ưu tiên mã hàng, số lượng và trạng thái. Trên màn hình hẹp, đưa chi tiết phụ vào màn hình riêng. Hộp xác nhận hủy đơn nêu mã đơn và lý do. Hộp xác nhận điều chỉnh kho nêu tên sản phẩm, màu, cỡ, số lượng trước và sau cùng lý do thay đổi. Xem [bảng trạng thái đơn](../product/BUSINESS_RULES.md) để giới hạn hành động.
