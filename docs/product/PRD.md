# Yêu cầu sản phẩm · Website bán quần áo

**Phạm vi bản đầu** · [Các quyết định D01–D10](../README.md)

## Mục tiêu của bản đầu

Khách có thể biết chính xác một mẫu áo còn màu và size mình cần hay không, xem tổng tiền trước khi mua và theo dõi đơn. Chủ cửa hàng có thể đăng sản phẩm, quản lý số lượng bán được theo từng mã hàng và xử lý đơn trên cùng hệ thống.

Bắt đầu với một cửa hàng bán lẻ trong nước và một kho. Tên thương hiệu là YOLO. Phân khúc khách hàng và danh mục kinh doanh chính thức vẫn chờ duyệt.

## Ngôn ngữ đã chốt

Tiếng Việt là ngôn ngữ duy nhất của toàn bộ website, bao gồm cửa hàng, tài khoản khách hàng và trang quản trị. Nội dung sản phẩm, chính sách, biểu mẫu, thông báo lỗi, trạng thái đơn hàng và email hệ thống đều dùng tiếng Việt có dấu. Không cần bộ chuyển ngôn ngữ.

## Bốn việc cần làm được

| Người dùng | Tình huống | Kết quả có thể kiểm tra |
|---|---|---|
| Khách vãng lai | Muốn mua áo trắng size M với ngân sách 400.000 đ | Lọc đúng tổ hợp, xem ảnh màu trắng, hướng dẫn chọn size và giá chung của mẫu áo |
| Khách có tài khoản | Muốn mua hai áo và theo dõi giao hàng | Xem trước phí giao, xác nhận một lần, nhận mã đơn và xem lịch sử trạng thái của mình |
| Nhân viên | Xử lý đơn khách vừa đặt | Xác nhận, giao và ghi thu COD, không được sửa sản phẩm |
| Quản trị viên | Muốn biết sau đơn trên còn bán được bao nhiêu áo | Xem số lượng theo SKU, lịch sử thay đổi, giờ và người thực hiện |

## Kịch bản demo xuyên suốt

1. Quản trị viên tạo áo thun Cotton giá 350.000 đ/chiếc, thêm ảnh từng màu, nhập ba chiếc trắng M và một chiếc đen L. Bật hiển thị sản phẩm.
2. Khách chọn áo trắng M, thêm hai chiếc vào giỏ rồi đăng nhập. Giỏ vẫn giữ đúng lựa chọn.
3. Khách điền địa chỉ, xem tiền hàng 700.000 đ, phí giao mẫu 30.000 đ và tổng COD **730.000 đ**.
4. Sau khi đặt, hệ thống tạo một đơn chờ xác nhận. Kho trắng M còn một chiếc, đen L vẫn còn một.
5. Nhân viên xác nhận, chuyển sang đang giao rồi ghi nhận giao thành công và đã thu tiền. Khách xem lại trạng thái, giá và địa chỉ lúc mua.
6. Quản trị viên đối chiếu COD tăng 730.000 đ, trắng M còn một và đen L còn một. Kiểm tra tên nhân viên trong lịch sử đơn.
7. Với đơn mới mua chiếc trắng M cuối cùng, thử hủy trước khi xác nhận. Tồn trắng M trở về một kể cả khi gửi lại yêu cầu hủy.

Giá và số lượng trên là dữ liệu mẫu dùng chung cho tài liệu và kiểm thử.

## Điều kiện nghiệm thu bản đầu

- Hoàn thành các tính năng P0 trong [phạm vi](FEATURES.md) và chạy được [các ca nghiệm thu](../testing/ACCEPTANCE_TESTS.md) với dữ liệu mẫu.
- Hai người mua đồng thời chiếc cuối cùng chỉ có một đơn thành công. Giá nhập từ trình duyệt không quyết định số tiền thu.
- Khách chỉ xem được đơn của mình. Nhân viên xử lý đơn theo BR06. Chỉ quản trị viên quản lý sản phẩm, điều chỉnh kho thủ công và xem tổng quan.
- Hoàn thành mua hàng ở cả màn hình điện thoại và máy tính, kể cả khi giá thay đổi hoặc một SKU vừa hết hàng.
- Có hướng dẫn dựng lại dữ liệu demo trong môi trường mới, dùng ảnh có quyền sử dụng và thông tin người mua giả lập.

## Giới hạn

Bản đầu chưa xử lý nhiều nhà bán, nhiều kho, thu tiền trực tuyến, đồng bộ hãng vận chuyển hay đổi trả tự động. Khách cần thấy chính sách giao hàng, đổi trả và kênh liên hệ trước khi đặt. Nội dung chính sách sẽ lấy từ cửa hàng sau khi duyệt, không tự đặt thời hạn hoặc cam kết hoàn tiền.
