# Phạm vi chức năng và quyền truy cập

**Theo D02, D03 và D10.** P0 là phạm vi nghiệm thu đầu tiên. P1 là danh sách cân nhắc sau đó. Khách vãng lai là người chưa đăng nhập.

## P0 · Mua hàng

| Mã | Chức năng | Kết quả mong đợi |
|---|---|---|
| F01 | Trang chủ và danh mục | Khách đi từ danh mục đến sản phẩm đang bán, tìm theo tên, lọc danh mục chính NAM hoặc NỮ, danh mục, bộ sưu tập, màu, size, khoảng giá, tình trạng còn hàng và sắp xếp giá |
| F02 | Chi tiết sản phẩm | Chọn màu đổi bộ ảnh. Chọn size cập nhật tồn và nút mua, giữ nguyên giá sản phẩm. Có chất liệu, mô tả và chính sách |
| F03 | Tài khoản | Đăng ký, đăng nhập email/mật khẩu, đăng xuất, xem và sửa tên, số điện thoại. Có luồng đặt lại mật khẩu qua email |
| F04 | Giỏ hàng | Thêm, đổi số lượng và xóa theo SKU. Gộp giỏ khi đăng nhập, báo mặt hàng đã ẩn, hết hàng hoặc đổi giá |
| F05 | Đặt hàng | Nhập người nhận, điện thoại, địa chỉ, ghi chú. Xem từng dòng hàng, phí giao và tổng tiền trước khi xác nhận COD |
| F06 | Đơn của tôi | Xem danh sách và chi tiết đơn, lịch sử trạng thái, tự hủy khi còn chờ xác nhận |

## P0 · Quản trị

| Mã | Chức năng | Kết quả mong đợi |
|---|---|---|
| F07 | Danh mục và sản phẩm | Tạo, sửa, ẩn danh mục và bộ sưu tập. Chọn và xem trước ảnh bắt buộc của danh mục. Tạo, sửa sản phẩm với ba trạng thái Bản nháp, Đang bán và Tạm ngừng bán. Xóa danh mục trống. Máy chủ tự tạo đường dẫn khi thêm sản phẩm, danh mục và bộ sưu tập. Khi lưu sản phẩm, bắt buộc chọn NAM hoặc NỮ rồi chọn một danh mục thuộc danh mục chính đó. Có thể chọn nhiều bộ sưu tập. Thêm màu bằng bảng chọn hoặc mã HEX có xem trước. Quản lý giá chung, mô tả, ảnh chính và thứ tự ảnh riêng từng màu, tối đa 6 ảnh mỗi màu |
| F08 | Biến thể và tồn | Máy chủ tự cấp SKU cho từng tổ hợp sản phẩm, màu và cỡ S, M, L, XL, XXL. Nhập tồn đầu kỳ hoặc sửa số lượng hiện có ngay trên biểu mẫu sản phẩm. Xem tổng theo sản phẩm, ghi lý do điều chỉnh và tra lịch sử theo SKU |
| F09 | Xử lý đơn | Tìm mã đơn, lọc theo ngày và trạng thái, xem người nhận, xác nhận, giao hàng, ghi nhận COD hoặc hàng hoàn |
| F10 | Tổng quan | Xem số đơn chờ xử lý, SKU hết hàng và tổng tiền COD đã thu trong khoảng ngày |

## Quyền tối thiểu

| Thao tác | Chưa đăng nhập | Khách hàng (CUSTOMER) | Nhân viên (STAFF) | Quản trị viên (ADMIN) |
|---|---|---|---|---|
| Xem hàng công khai và chính sách | Có | Có | Có | Có |
| Quản lý giỏ | Trên thiết bị | Giỏ của mình | — | — |
| Đặt và xem đơn cá nhân | Cần đăng nhập | Đơn của mình | — | — |
| Xem đơn vận hành, thông tin giao hàng, xác nhận, giao, ghi thu COD và nhận hàng hoàn | Không | Không | Có | Có |
| Hủy đơn | Không | Đơn của mình khi chờ xác nhận | Không | Trước khi bàn giao vận chuyển |
| Quản lý danh mục, sản phẩm, ảnh, giá và SKU | Không | Không | Không | Có |
| Điều chỉnh kho thủ công và xem báo cáo tổng quan | Không | Không | Không | Có |

Áp dụng quyền tối thiểu cho nhân viên theo D02 và D06. Hệ thống cập nhật kho khi nhận hàng hoàn theo đơn. Nhân viên không được nhập kho tùy ý. Đăng ký công khai chỉ tạo CUSTOMER. Cấp STAFF và ADMIN bằng quy trình nội bộ. API kiểm tra quyền cho từng thao tác, kể cả khi người dùng tự nhập URL.

## P1 · Chờ chọn sau bản đầu

- Mua hàng không cần tài khoản, đăng nhập Google, sổ địa chỉ và yêu thích.
- Đánh giá sau mua, voucher, bộ sưu tập, banner có thể chỉnh và lọc nâng cao.
- Thanh toán VNPay Sandbox, tích hợp hãng vận chuyển và đổi trả trực tuyến.
- Bổ sung vai trò nhân viên kho chuyên biệt, quản lý khách hàng và thông báo thời gian thực.

Xem [quy tắc nghiệp vụ](BUSINESS_RULES.md) cho các tình huống biên và [sơ đồ màn hình](../design/DESIGN_SYSTEM.md) cho đường dẫn dự kiến.
