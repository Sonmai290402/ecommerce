# Quy tắc nghiệp vụ bán quần áo

Các quy tắc dưới đây áp dụng theo [D01–D07 và D11–D17](../README.md). Số tiền thể hiện bằng đồng Việt Nam, số lượng tính theo chiếc.

## BR01 · Sản phẩm và biến thể

- D21 · Tự tạo đường dẫn từ tên sản phẩm, danh mục và bộ sưu tập khi tạo mới. Chuyển chữ thường, bỏ dấu tiếng Việt, thay cụm ký tự phân cách bằng dấu gạch ngang. Nếu trùng trong cùng loại, thêm `-2`, `-3`… Giữ nguyên đường dẫn khi đổi tên để liên kết cũ vẫn hoạt động.
- D24 · Mỗi danh mục thuộc một danh mục chính (NAM hoặc NỮ). Chỉ hiển thị tên riêng của danh mục. Khi tạo phải chọn một ảnh. Khi sửa giữ nguyên ảnh nếu không chọn ảnh mới. Trang chủ dùng ảnh của danh mục, kể cả khi chưa có sản phẩm.
- Mỗi sản phẩm thuộc một danh mục của NAM hoặc NỮ. Có thể chọn từ 0 đến nhiều bộ sưu tập, độc lập với danh mục. Ẩn bộ sưu tập giữ nguyên các liên kết và không làm ẩn sản phẩm. Ẩn danh mục ẩn tất cả sản phẩm thuộc danh mục đó. ADMIN chỉ được xóa danh mục trống, kể cả khi mọi sản phẩm liên kết đều tạm ngừng bán hoặc ở dạng nháp thì vẫn phải giữ danh mục. Các mẫu dùng chung danh sách màu và kích cỡ. Theo D22, tạm ẩn hướng dẫn kích cỡ dùng chung. Tạo, sửa và mở bán không yêu cầu số đo.
- Sản phẩm là mẫu thiết kế. SKU là mã hàng có thể bán, tương ứng với đúng một tổ hợp sản phẩm, màu, size. Chỉ chọn S, M, L, XL, XXL. SKU cũ ngoài danh sách được giữ để tra cứu.
- Máy chủ tự cấp SKU duy nhất cho mỗi biến thể mới. Đổi tên sản phẩm hay đổi trạng thái bán vẫn giữ SKU cũ. Không tái sử dụng mã đã bán cho màu hoặc size khác. Giá được lưu một lần trên sản phẩm, dùng chung cho mọi màu và kích cỡ và phải lớn hơn 0 khi mở bán.
- D26 · Mỗi màu của một sản phẩm có tối đa 6 ảnh, kể cả ảnh chính. Nếu chọn quá số chỗ còn lại, từ chối cả lượt chọn và giữ nguyên các ảnh đã có.
- Chỉ công khai khi danh mục đang hiển thị, sản phẩm ở trạng thái “Đang bán”, mỗi màu đang bán có ít nhất một ảnh riêng dùng chung cho mọi cỡ của màu đó và ít nhất một SKU đang bán. Khi hết toàn bộ tồn, giữ trang chi tiết với nhãn “Hết hàng”.
- Chuyển sản phẩm sang “Tạm ngừng bán” sẽ ngăn thêm vào giỏ và đặt mới. Đơn cũ vẫn hiển thị nội dung tại thời điểm mua.

## BR02 · Lọc sản phẩm

Lọc khoảng giá và sắp xếp theo giá sản phẩm. Màu, kích cỡ và tình trạng còn hàng phải cùng khớp trên một SKU đang bán. Ví dụ mẫu áo chỉ có trắng M và đen L thì lọc trắng L không trả về mẫu đó. Hiển thị một giá duy nhất kể cả khi khách đổi biến thể.

## BR03 · Giỏ hàng

Khách vãng lai chỉ lưu giỏ trong trình duyệt trên thiết bị. Giỏ trên máy chủ thuộc về tài khoản khách hàng.

- Mỗi giỏ có tối đa một dòng cho mỗi SKU. Số lượng là số nguyên dương. Xóa dòng bằng thao tác riêng.
- Thêm vào giỏ chưa trừ kho. Khi đăng nhập, cộng số lượng trùng SKU từ giỏ trên thiết bị và giỏ tài khoản. Chỉ xóa giỏ trên thiết bị khi máy chủ xác nhận gộp thành công. Gửi lại cùng mã gộp không cộng lần hai.
- Nếu tổng vượt tồn hoặc hàng đã ẩn, đánh dấu dòng cần sửa và chặn đặt hàng. Khách quyết định giảm số lượng hoặc xóa. Không tự đổi size, màu hay số lượng.
- Đăng xuất phải xóa dữ liệu giỏ tài khoản khỏi giao diện thiết bị, giữ giỏ trên máy chủ cho lần sau.

## BR04 · Tính tiền

| Thành phần | Quy tắc | Ví dụ |
|---|---|---:|
| Tiền dòng | Đơn giá sản phẩm tại thời điểm đặt × số lượng | 350.000 × 2 |
| Tiền hàng | Tổng các dòng | 700.000 đ |
| Phí giao | Một lần trên mỗi đơn, lấy từ cấu hình máy chủ | 30.000 đ |
| Tổng COD | Tiền hàng + phí giao | **730.000 đ** |

Máy chủ tính lại từ giỏ và bảng giá. Nếu nội dung giỏ, giá hoặc phí khác bản khách vừa xác nhận, trả bản mới để khách duyệt lại. Không tạo đơn hoặc trừ kho trước khi khách đồng ý.

## BR05 · Đặt hàng và tồn kho

1. Kiểm tra người mua, người nhận, điện thoại, địa chỉ và giỏ không rỗng. Đối chiếu mã yêu cầu để nhận biết lần gửi lại.
2. Trong một giao dịch PostgreSQL, đọc lại giỏ, kiểm tra giá, trạng thái bán và số lượng. Chỉ giảm tồn khi còn đủ. Nếu một SKU thiếu, hoàn tác toàn bộ giao dịch, giữ nguyên giỏ.
3. Lưu đơn, địa chỉ nhận, giá và mô tả từng dòng tại lúc mua. Ghi lịch sử trạng thái, biến động tồn và xóa các dòng giỏ đã mua trong cùng giao dịch.
4. Nếu gửi lại đúng yêu cầu sau khi mất mạng, trả về đơn cũ. Nếu cùng mã nhưng khác nội dung, báo xung đột.

Dùng một số lượng **có thể bán** cho mỗi SKU ở bản đầu. Không trừ thêm lần nữa khi xác nhận hoặc giao hàng. Khi kiểm kê, ghi chênh lệch kèm người thao tác và lý do.

D25 · ADMIN nhập số nguyên không âm theo từng màu và cỡ. Tổng tồn là tổng các biến thể, kể cả biến thể tạm ngừng bán. Biến thể mới mặc định 0, số dương được ghi nhập đầu kỳ. Khi sửa, chỉ ghi chênh lệch của các dòng thay đổi với lý do chung bắt buộc. Nếu một dòng cần sửa đã thay đổi trong kho, hủy toàn bộ lần lưu. Giữ nguyên số dư mới nhất của các dòng không sửa.

Sau khi đặt, F06 hiển thị mã đơn, thông tin người nhận, các dòng hàng và tổng COD. Khách xem lịch sử của chính mình, lọc theo trạng thái và xác nhận hủy qua hộp thoại khi đơn còn chờ xác nhận. Ảnh minh họa lấy từ ảnh chính hiện tại của màu. Tên, màu, cỡ và giá vẫn theo lúc mua.

## BR06 · Vòng đời đơn COD

| Từ | Đến | Ai thực hiện | Tác động |
|---|---|---|---|
| Chưa có đơn | `PENDING` · Chờ xác nhận | Khách đặt | Trừ kho, thanh toán `UNPAID` |
| `PENDING` | `CONFIRMED` · Đã xác nhận | Nhân viên hoặc quản trị viên | Không đổi kho |
| `PENDING` | `CANCELLED` · Đã hủy | Chủ đơn hoặc quản trị viên | Hoàn kho một lần |
| `CONFIRMED` | `CANCELLED` | Quản trị viên | Hoàn kho một lần |
| `CONFIRMED` | `SHIPPING` · Đang giao | Nhân viên hoặc quản trị viên | Không đổi kho |
| `SHIPPING` | `DELIVERED` · Đã giao | Nhân viên hoặc quản trị viên | Xác nhận đã thu COD, chuyển `PAID` và ghi thời điểm thu |
| `SHIPPING` | `RETURNING` · Giao thất bại, đang hoàn | Nhân viên hoặc quản trị viên | Chưa nhập lại kho |
| `RETURNING` | `RETURNED` · Đã nhận lại | Nhân viên hoặc quản trị viên | Kiểm đếm từng dòng, chỉ cộng lại hàng bán được |

`CANCELLED`, `RETURNED` và `DELIVERED` kết thúc luồng bản đầu. Từ chối chuyển trạng thái trái bảng. Ghi trạng thái, người thao tác, thời điểm và lý do khi hủy hoặc hoàn. Cập nhật trạng thái và tác động tồn trong cùng giao dịch, có điều kiện trên trạng thái cũ để tránh ghi hai lần.

Ghi nhận đủ tiền COD một lần khi giao thành công. Nếu giao thất bại, kiểm đếm toàn đơn trong một lần, ghi số nhập lại cho từng dòng kể cả khi bằng 0.

Ví dụ giao thất bại hai áo, khi nhận lại có một chiếc hỏng. Quản trị viên ghi một chiếc bán được và lý do loại chiếc còn lại. Tồn chỉ tăng một. Đổi trả sau giao thành công được xử lý thủ công ở bản đầu.

## BR07 · Báo cáo và dữ liệu cá nhân

- Tổng COD đã thu bằng tổng tiền gồm phí giao của đơn `DELIVERED` và `PAID`, lọc theo thời điểm thu tiền. Chỉ số này khác doanh thu hàng hóa chưa gồm phí giao.
- Lưu thời gian theo UTC, hiển thị và lọc ngày theo giờ Việt Nam. Đếm đơn chờ và SKU hết hàng theo trạng thái hiện tại.
- Khách không xem được đơn người khác dù biết mã. Danh sách đơn quản trị chỉ hiển thị thông tin cần thiết, chi tiết liên hệ nằm ở màn hình xử lý đơn.

- Ngừng bán sản phẩm, biến thể hoặc khóa tài khoản đã phát sinh giao dịch để giữ nguyên lịch sử đơn và kho.

## BR08 · Quyền vận hành

Mỗi tài khoản có đúng một vai trò. Nhân viên được tra cứu đơn, xem thông tin cần giao và thực hiện các bước được phép trong BR06. Chỉ quản trị viên quản lý danh mục, sản phẩm, giá, ảnh, biến thể, điều chỉnh kho thủ công và xem báo cáo tổng quan. Khi nhận hàng hoàn, hệ thống cập nhật tồn theo từng dòng đơn và ghi người thực hiện. Kiểm tra vai trò và trạng thái đơn trước khi ghi thay đổi.
